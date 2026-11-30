ALTER TABLE public.usage_events
  ADD COLUMN IF NOT EXISTS connection_id text,
  ADD COLUMN IF NOT EXISTS connection_name text,
  ADD COLUMN IF NOT EXISTS connection_host text;

CREATE INDEX IF NOT EXISTS usage_events_user_connection_created_idx
  ON public.usage_events (user_id, connection_id, created_at DESC);
