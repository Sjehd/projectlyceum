-- ============================================================================
-- PROJECT LYCEUM - MIGRATION 002: BDFL RBAC HARDENING & IMMUTABLE AUDIT LOGS
-- ============================================================================

-- 1. IMMUTABLE ADMIN & MODERATOR AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL CHECK (actor_role IN ('admin', 'moderator')),
  action TEXT NOT NULL CHECK (char_length(trim(action)) BETWEEN 2 AND 60),
  target_type TEXT NOT NULL CHECK (target_type IN ('project', 'profile', 'system')),
  target_id TEXT NOT NULL,
  target_label TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created
  ON public.admin_audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_actor
  ON public.admin_audit_logs (actor_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_target
  ON public.admin_audit_logs (target_type, target_id);

-- 2. ENABLE RLS ON AUDIT LOGS (Append-Only for Staff, Read-Only for Staff, Never Deletable via API)
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff can read audit logs" ON public.admin_audit_logs;
CREATE POLICY "Staff can read audit logs"
  ON public.admin_audit_logs FOR SELECT
  USING (public.is_staff());

DROP POLICY IF EXISTS "Staff can insert own audit entries" ON public.admin_audit_logs;
CREATE POLICY "Staff can insert own audit entries"
  ON public.admin_audit_logs FOR INSERT
  WITH CHECK (
    public.is_staff()
    AND actor_id = auth.uid()
  );

-- 3. TIGHTEN BDFL CONTROL: ONLY PROJECT OWNERS OR BDFL ADMIN CAN HARD-DELETE PROJECTS
-- (Moderators can approve, reject, or unfeature, but cannot permanently wipe records)
DROP POLICY IF EXISTS "Owners and admins can delete projects" ON public.projects;
CREATE POLICY "Owners and admins can delete projects"
  ON public.projects FOR DELETE
  USING (auth.uid() = owner_id OR public.is_admin());

DROP POLICY IF EXISTS "Users and staff can delete thumbnails" ON storage.objects;
CREATE POLICY "Users and admins can delete thumbnails"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'project-thumbnails'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

-- 4. TABLE-LEVEL GRANTS FOR AUDIT LOGS
GRANT SELECT, INSERT ON TABLE public.admin_audit_logs TO authenticated;
GRANT ALL ON TABLE public.admin_audit_logs TO service_role;

-- 5. RELOAD POSTGREST SCHEMA CACHE
NOTIFY pgrst, 'reload schema';