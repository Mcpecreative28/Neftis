CREATE TABLE IF NOT EXISTS public.ai_connections (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  label text NOT NULL,
  base_url text NOT NULL,
  selected_model text NOT NULL,
  models jsonb NOT NULL DEFAULT '[]'::jsonb,
  secret_ciphertext text NOT NULL,
  secret_iv text NOT NULL,
  secret_tag text NOT NULL,
  key_version text NOT NULL DEFAULT 'v1',
  enabled boolean NOT NULL DEFAULT true,
  state text NOT NULL DEFAULT 'new',
  note text NOT NULL DEFAULT '',
  balance text NOT NULL DEFAULT '',
  empty boolean NOT NULL DEFAULT false,
  limits text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_connections_user_id_idx ON public.ai_connections (user_id);
