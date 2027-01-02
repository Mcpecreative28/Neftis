import { neon } from '@neondatabase/serverless';

function database() {
  const url = process.env.NEFTIS_JOBS_DATABASE_URL;
  if (!url) throw new Error('NEFTIS_JOBS_DATABASE_URL is required.');
  return neon(url);
}

export type JobEvent = Record<string, unknown>;
export type JobBatch = { events: JobEvent[]; text: string; thinking: string };

export async function createJob(userId: string, payload: { ciphertext: string; iv: string }) {
  const rows = await database()`INSERT INTO neftis_jobs.ai_jobs (user_id, payload_ciphertext, payload_iv) VALUES (${userId}, ${payload.ciphertext}, ${payload.iv}) RETURNING id`;
  return String(rows[0].id);
}

export async function setWorkflowRun(jobId: string, runId: string) {
  await database()`UPDATE neftis_jobs.ai_jobs SET workflow_run_id = ${runId}, updated_at = now() WHERE id = ${jobId}::uuid`;
}

export async function beginJobAttempt(jobId: string) {
  const rows = await database()`UPDATE neftis_jobs.ai_jobs SET status = 'running', attempt = attempt + 1, events = '[]'::jsonb, response_text = '', thinking_text = '', error = NULL, stats = NULL, updated_at = now() WHERE id = ${jobId}::uuid AND status = 'queued' RETURNING attempt`;
  return rows[0] ? Number(rows[0].attempt) : null;
}

export async function cancelJobForUser(jobId: string, userId: string) {
  await database()`UPDATE neftis_jobs.ai_jobs SET status = 'canceled', completed_at = now(), updated_at = now(), payload_ciphertext = '', payload_iv = '' WHERE id = ${jobId}::uuid AND user_id = ${userId}::uuid AND status IN ('queued', 'running')`;
}

export async function readJobPayload(jobId: string) {
  const rows = await database()`SELECT user_id, payload_ciphertext, payload_iv, attempt, response_text, thinking_text FROM neftis_jobs.ai_jobs WHERE id = ${jobId}::uuid LIMIT 1`;
  if (!rows[0]) throw new Error('Job not found.');
  return {
    userId: String(rows[0].user_id),
    ciphertext: String(rows[0].payload_ciphertext),
    iv: String(rows[0].payload_iv),
    attempt: Number(rows[0].attempt),
    responseText: String(rows[0].response_text ?? ''),
    thinkingText: String(rows[0].thinking_text ?? ''),
  };
}

export async function getJobOwnerAndTiming(jobId: string) {
  const rows = await database()`SELECT user_id, created_at FROM neftis_jobs.ai_jobs WHERE id = ${jobId}::uuid LIMIT 1`;
  if (!rows[0]) return null;
  return {
    userId: String(rows[0].user_id),
    createdAt: new Date(rows[0].created_at as string | Date),
  };
}

export async function appendJobBatch(jobId: string, attempt: number, batch: JobBatch) {
  if (!batch.events.length && !batch.text && !batch.thinking) return;
  await database()`UPDATE neftis_jobs.ai_jobs
    SET events = events || ${JSON.stringify(batch.events)}::jsonb,
        response_text = response_text || ${batch.text},
        thinking_text = thinking_text || ${batch.thinking},
        updated_at = now()
    WHERE id = ${jobId}::uuid AND attempt = ${attempt} AND status = 'running'`;
}

export async function completeJob(jobId: string, attempt: number, stats: unknown) {
  await database()`UPDATE neftis_jobs.ai_jobs SET status = 'completed', stats = ${JSON.stringify(stats)}::jsonb, completed_at = now(), updated_at = now(), payload_ciphertext = '', payload_iv = '' WHERE id = ${jobId}::uuid AND attempt = ${attempt} AND status = 'running'`;
}

export async function failJob(jobId: string, attempt: number, message: string) {
  await database()`UPDATE neftis_jobs.ai_jobs SET status = 'failed', error = ${message.slice(0, 1000)}, completed_at = now(), updated_at = now(), payload_ciphertext = '', payload_iv = '' WHERE id = ${jobId}::uuid AND attempt = ${attempt} AND status = 'running'`;
}

export async function markJobStartFailed(jobId: string, message: string) {
  await database()`UPDATE neftis_jobs.ai_jobs SET status = 'failed', error = ${message.slice(0, 1000)}, completed_at = now(), updated_at = now(), payload_ciphertext = '', payload_iv = '' WHERE id = ${jobId}::uuid AND status = 'queued'`;
}

export async function getJobForUser(jobId: string, userId: string) {
  const rows = await database()`SELECT id, status, events, response_text, thinking_text, error, stats, workflow_run_id, created_at, updated_at, completed_at FROM neftis_jobs.ai_jobs WHERE id = ${jobId}::uuid AND user_id = ${userId} LIMIT 1`;
  return rows[0] ?? null;
}

export type UsageRecord = { id: string; at: string; inTok: number; outTok: number; via: string; source: 'provider' | 'estimated' };

export async function getUsageForUser(userId: string, since: Date): Promise<UsageRecord[]> {
  const rows = await database()`SELECT id, stats, completed_at
    FROM neftis_jobs.ai_jobs
    WHERE user_id = ${userId}::uuid
      AND status = 'completed'
      AND completed_at >= ${since.toISOString()}::timestamptz
      AND stats IS NOT NULL
    ORDER BY completed_at ASC
    LIMIT 10000`;
  return rows.flatMap((row) => {
    const raw = row.stats;
    const stats = (typeof raw === 'string' ? JSON.parse(raw) : raw) as Record<string, unknown> | null;
    if (!stats || !row.completed_at) return [];
    const input = Number(stats.inTok);
    const output = Number(stats.outTok);
    return [{
      id: String(row.id),
      at: new Date(row.completed_at as string | Date).toISOString(),
      inTok: Number.isFinite(input) ? Math.max(0, Math.floor(input)) : 0,
      outTok: Number.isFinite(output) ? Math.max(0, Math.floor(output)) : 0,
      via: typeof stats.via === 'string' ? stats.via.slice(0, 180) : '',
      source: stats.source === 'estimated' ? 'estimated' : 'provider',
    }];
  });
}

export type EncryptedJobCheckpoint = {
  version: 1;
  ciphertext: string;
  iv: string;
  meta: {
    routeIndex: number;
    round: number;
    phase: 'model' | 'tool' | 'awaiting-model' | 'complete';
    updatedAt: string;
  };
};

/**
 * Stores only an authenticated-encryption envelope in the existing progress
 * column. Conversation history, tool arguments/results and provider state must
 * be encrypted by the caller before they cross this persistence boundary.
 */
export async function saveJobCheckpoint(
  jobId: string,
  attempt: number,
  checkpoint: Omit<EncryptedJobCheckpoint, 'version' | 'meta'> & {
    meta: Omit<EncryptedJobCheckpoint['meta'], 'updatedAt'>;
  },
) {
  if (!checkpoint.ciphertext || !checkpoint.iv) throw new Error('Encrypted checkpoint is incomplete.');
  if (checkpoint.ciphertext.length > 5_500_000) throw new Error('Work checkpoint exceeds the storage limit.');
  if (!Number.isInteger(checkpoint.meta.routeIndex) || checkpoint.meta.routeIndex < 0) throw new Error('Invalid checkpoint route index.');
  if (!Number.isInteger(checkpoint.meta.round) || checkpoint.meta.round < 0) throw new Error('Invalid checkpoint round.');
  if (!['model', 'tool', 'awaiting-model', 'complete'].includes(checkpoint.meta.phase)) throw new Error('Invalid checkpoint phase.');

  const envelope: EncryptedJobCheckpoint = {
    version: 1,
    ciphertext: checkpoint.ciphertext,
    iv: checkpoint.iv,
    meta: { ...checkpoint.meta, updatedAt: new Date().toISOString() },
  };
  const rows = await database()`UPDATE neftis_jobs.ai_jobs
    SET progress = ${JSON.stringify(envelope)}::jsonb, updated_at = now()
    WHERE id = ${jobId}::uuid AND attempt = ${attempt} AND status = 'running'
    RETURNING id`;
  return rows.length > 0;
}

/** Returns an encrypted checkpoint only for the currently running attempt. */
export async function readJobCheckpoint(jobId: string, attempt: number): Promise<EncryptedJobCheckpoint | null> {
  const rows = await database()`SELECT progress FROM neftis_jobs.ai_jobs
    WHERE id = ${jobId}::uuid AND attempt = ${attempt} AND status = 'running'
    LIMIT 1`;
  if (!rows[0]) return null;

  const raw = rows[0].progress;
  const value = (typeof raw === 'string' ? JSON.parse(raw) : raw) as Partial<EncryptedJobCheckpoint> | null;
  if (!value || value.version !== 1 || typeof value.ciphertext !== 'string' || typeof value.iv !== 'string' || !value.meta) return null;
  const meta = value.meta as Partial<EncryptedJobCheckpoint['meta']>;
  if (!Number.isInteger(meta.routeIndex) || !Number.isInteger(meta.round) ||
      !['model', 'tool', 'awaiting-model', 'complete'].includes(String(meta.phase)) ||
      typeof meta.updatedAt !== 'string') return null;
  return value as EncryptedJobCheckpoint;
}

/** Clears checkpoint material after terminal completion; no plaintext is involved. */
export async function clearJobCheckpoint(jobId: string, attempt: number) {
  await database()`UPDATE neftis_jobs.ai_jobs
    SET progress = '[]'::jsonb, updated_at = now()
    WHERE id = ${jobId}::uuid AND attempt = ${attempt} AND status IN ('completed', 'failed', 'canceled')`;
}
