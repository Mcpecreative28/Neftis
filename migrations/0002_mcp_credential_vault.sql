CREATE TABLE IF NOT EXISTS public.mcp_connections (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  name text NOT NULL,
  url text NOT NULL,
  auth text NOT NULL CHECK (auth IN ('bearer', 'x-api-key', 'x-goog-api-key', 'none')),
  catalog_id text,
  secret_ciphertext text NOT NULL,
  secret_iv text NOT NULL,
  secret_tag text NOT NULL,
  key_version text NOT NULL DEFAULT 'v1',
  tools jsonb NOT NULL DEFAULT '[]'::jsonb,
  enabled_tools jsonb NOT NULL DEFAULT '[]'::jsonb,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT mcp_connections_user_id_id_unique UNIQUE (user_id, id)
);

CREATE INDEX IF NOT EXISTS mcp_connections_user_id_idx
  ON public.mcp_connections (user_id);
