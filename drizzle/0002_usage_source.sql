ALTER TABLE public.usage_events ADD COLUMN IF NOT EXISTS usage_source text NOT NULL DEFAULT 'reported';
