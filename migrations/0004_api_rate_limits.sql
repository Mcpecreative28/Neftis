CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  key text PRIMARY KEY,
  count integer NOT NULL DEFAULT 0,
  reset_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS api_rate_limits_reset_at_idx ON public.api_rate_limits (reset_at);
