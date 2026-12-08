-- Neftis production schema alignment
-- Apply manually in Neon SQL Editor only after confirming the target branch
-- and taking a recoverable backup/restore point.
-- Safe to re-run for a fully absent or already-created schema.
-- This migration does not drop, truncate, rewrite, or delete application data.

BEGIN;

CREATE TABLE IF NOT EXISTS public.ai_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  label text NOT NULL,
  base_url text NOT NULL,
  selected_model text NOT NULL,
  models jsonb DEFAULT '[]'::jsonb NOT NULL,
  secret_ciphertext text NOT NULL,
  secret_iv text NOT NULL,
  secret_tag text NOT NULL,
  key_version text DEFAULT 'v1' NOT NULL,
  enabled boolean DEFAULT true NOT NULL,
  state text DEFAULT 'new' NOT NULL,
  note text DEFAULT '' NOT NULL,
  balance text DEFAULT '' NOT NULL,
  empty boolean DEFAULT false NOT NULL,
  limits text DEFAULT '' NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT ai_connections_user_id_neon_auth_user_id_fk
    FOREIGN KEY (user_id) REFERENCES neon_auth."user"(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.mcp_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  name text NOT NULL,
  url text NOT NULL,
  auth text NOT NULL,
  catalog_id text,
  secret_ciphertext text NOT NULL,
  secret_iv text NOT NULL,
  secret_tag text NOT NULL,
  key_version text DEFAULT 'v1' NOT NULL,
  tools jsonb DEFAULT '[]'::jsonb NOT NULL,
  enabled_tools jsonb DEFAULT '[]'::jsonb NOT NULL,
  enabled boolean DEFAULT true NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT mcp_connections_auth_check
    CHECK (auth IN ('bearer', 'x-api-key', 'x-goog-api-key', 'none')),
  CONSTRAINT mcp_connections_user_id_neon_auth_user_id_fk
    FOREIGN KEY (user_id) REFERENCES neon_auth."user"(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  key text PRIMARY KEY NOT NULL,
  count integer DEFAULT 0 NOT NULL,
  reset_at timestamptz NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'neftis_app') THEN
    RAISE EXCEPTION 'Required database role neftis_app does not exist; stop and verify the target Neon branch.';
  END IF;
END
$$;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.ai_connections, public.mcp_connections, public.api_rate_limits
  TO neftis_app;

COMMIT;
