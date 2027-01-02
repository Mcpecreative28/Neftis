-- Additive migration for announcement API-key gifts and claim tracking.
-- Safe to re-run. Does not modify existing announcement rows beyond defaults.
ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS gift_label text,
  ADD COLUMN IF NOT EXISTS gift_base_url text,
  ADD COLUMN IF NOT EXISTS gift_model text,
  ADD COLUMN IF NOT EXISTS gift_ciphertext text,
  ADD COLUMN IF NOT EXISTS gift_iv text,
  ADD COLUMN IF NOT EXISTS gift_tag text,
  ADD COLUMN IF NOT EXISTS gift_key_version text,
  ADD COLUMN IF NOT EXISTS gift_claim_limit integer;

CREATE TABLE IF NOT EXISTS public.announcement_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  announcement_id uuid NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  connection_id uuid REFERENCES public.ai_connections(id) ON DELETE SET NULL,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT announcement_claims_announcement_id_user_id_key UNIQUE (announcement_id, user_id)
);

CREATE INDEX IF NOT EXISTS announcement_claims_announcement_id_idx
  ON public.announcement_claims (announcement_id);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'neftis_app') THEN
    GRANT SELECT, INSERT ON public.usage_events TO neftis_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements TO neftis_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcement_claims TO neftis_app;
  END IF;
END $$;
