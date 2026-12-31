CREATE TABLE IF NOT EXISTS public.workspace_memories (
  id text NOT NULL,
  user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  tags jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  CONSTRAINT workspace_memories_user_id_id_unique UNIQUE (user_id, id)
);

CREATE INDEX IF NOT EXISTS workspace_memories_user_updated_idx
  ON public.workspace_memories (user_id, updated_at DESC);
