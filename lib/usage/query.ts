import { getUsageForUser, type UsageRecord as JobUsageRecord } from '../jobs/store';

export type UnifiedUsageRecord = {
  id: string;
  at: string;
  inTok: number;
  outTok: number;
  via: string;
  source: 'provider' | 'estimated';
  provider: string;
  model: string;
};

const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');
const tokenCount = (value: unknown) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(0, Math.min(10_000_000, Math.floor(numeric)));
};

function splitVia(via: string): { provider: string; model: string } {
  const index = via.lastIndexOf(' / ');
  if (index < 0) return { provider: via || 'Unknown provider', model: '' };
  return { provider: via.slice(0, index) || 'Unknown provider', model: via.slice(index + 3) };
}

function fromJob(row: JobUsageRecord): UnifiedUsageRecord {
  const parts = splitVia(row.via);
  return { ...row, ...parts };
}

export async function getUnifiedUsage(userId: string, since: Date): Promise<UnifiedUsageRecord[]> {
  const records = new Map<string, UnifiedUsageRecord>();
  let mainError: unknown = null;
  let jobsError: unknown = null;
  let mainSucceeded = false;
  let jobsSucceeded = false;

  try {
    const [{ db }, schema, drizzle] = await Promise.all([
      import('../database'),
      import('../database/schema'),
      import('drizzle-orm'),
    ]);
    const rows = await db
      .select({
        requestId: schema.usageEvents.requestId,
        provider: schema.usageEvents.provider,
        model: schema.usageEvents.model,
        inputTokens: schema.usageEvents.inputTokens,
        outputTokens: schema.usageEvents.outputTokens,
        usageSource: schema.usageEvents.usageSource,
        createdAt: schema.usageEvents.createdAt,
      })
      .from(schema.usageEvents)
      .where(drizzle.and(drizzle.eq(schema.usageEvents.userId, userId), drizzle.gte(schema.usageEvents.createdAt, since)))
      .orderBy(drizzle.asc(schema.usageEvents.createdAt))
      .limit(10000);
    for (const row of rows) {
      const provider = clip(row.provider, 160) || 'Unknown provider';
      const model = clip(row.model, 120);
      records.set(row.requestId, {
        id: row.requestId,
        at: new Date(row.createdAt).toISOString(),
        inTok: tokenCount(row.inputTokens),
        outTok: tokenCount(row.outputTokens),
        via: [provider, model].filter(Boolean).join(' / '),
        source: row.usageSource === 'estimated' ? 'estimated' : 'provider',
        provider,
        model,
      });
    }
    mainSucceeded = true;
  } catch (error) {
    mainError = error;
  }

  if (process.env.NEFTIS_JOBS_DATABASE_URL) {
    try {
      const legacy = await getUsageForUser(userId, since);
      for (const row of legacy) {
        if (!records.has(row.id)) records.set(row.id, fromJob(row));
      }
      jobsSucceeded = true;
    } catch (error) {
      jobsError = error;
    }
  } else {
    jobsError = new Error('NEFTIS_JOBS_DATABASE_URL is not configured.');
  }

  if (!mainSucceeded && !jobsSucceeded) {
    const detail = [mainError, jobsError].filter(Boolean).map((error) => (error instanceof Error ? error.message : String(error))).join(' | ');
    throw new Error(detail || 'Usage storage is unavailable.');
  }

  return [...records.values()].sort((a, b) => a.at.localeCompare(b.at));
}
