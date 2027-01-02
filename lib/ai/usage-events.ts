export type UsageEventInput = {
  userId: string;
  requestId: string;
  provider?: string;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  source?: 'provider' | 'estimated' | 'reported';
  connectionId?: string;
  connectionName?: string;
  connectionHost?: string;
};

const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const tokenCount = (value: unknown) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(0, Math.min(10_000_000, Math.floor(numeric)));
};

/**
 * Best-effort usage ledger write. A missing table or transient database error
 * must never fail a completed chat or background job.
 */
export async function recordUsageEvent(input: UsageEventInput): Promise<void> {
  if (!input.userId || !input.requestId) return;
  const source = input.source === 'estimated' ? 'estimated' : 'reported';
  try {
    const [{ db }, schema] = await Promise.all([
      import('../database'),
      import('../database/schema'),
    ]);
    await db.insert(schema.usageEvents).values({
      userId: input.userId,
      requestId: clip(input.requestId, 120),
      provider: clip(input.provider, 160) || 'Unknown provider',
      model: clip(input.model, 120) || 'unknown',
      inputTokens: tokenCount(input.inputTokens),
      outputTokens: tokenCount(input.outputTokens),
      usageSource: source,
      connectionId: clip(input.connectionId, 120) || null,
      connectionName: clip(input.connectionName, 160) || null,
      connectionHost: clip(input.connectionHost, 160) || null,
    }).onConflictDoNothing({ target: schema.usageEvents.requestId });
  } catch (error) {
    console.warn('[Neftis usage] Could not record usage event', error instanceof Error ? error.message : 'unknown error');
  }
}
