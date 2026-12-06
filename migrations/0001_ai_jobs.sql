CREATE SCHEMA IF NOT EXISTS neftis_jobs;

CREATE TABLE IF NOT EXISTS neftis_jobs.ai_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'running', 'completed', 'failed', 'canceled')),
  payload_ciphertext text NOT NULL,
  payload_iv text NOT NULL,
  progress jsonb NOT NULL DEFAULT '[]'::jsonb,
  events jsonb NOT NULL DEFAULT '[]'::jsonb,
  response_text text NOT NULL DEFAULT '',
  thinking_text text NOT NULL DEFAULT '',
  error text,
  stats jsonb,
  workflow_run_id text,
  attempt integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS ai_jobs_user_created_idx
  ON neftis_jobs.ai_jobs (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS ai_jobs_status_created_idx
  ON neftis_jobs.ai_jobs (status, created_at ASC);
