-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Reassert the archive RPC and staff audit schema for deployments that missed
-- the original migrations or have a stale PostgREST schema cache.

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

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff can read audit logs"
  ON public.admin_audit_logs;
CREATE POLICY "Staff can read audit logs"
  ON public.admin_audit_logs FOR SELECT
  USING (public.is_staff());

DROP POLICY IF EXISTS "Staff can insert own audit entries"
  ON public.admin_audit_logs;
CREATE POLICY "Staff can insert own audit entries"
  ON public.admin_audit_logs FOR INSERT
  WITH CHECK (
    public.is_staff()
    AND actor_id = auth.uid()
  );

GRANT SELECT, INSERT ON TABLE public.admin_audit_logs TO authenticated;
GRANT ALL ON TABLE public.admin_audit_logs TO service_role;
REVOKE UPDATE, DELETE ON TABLE public.admin_audit_logs FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_archive_facets()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH approved AS (
    SELECT university, category, looking_for_contributors, is_featured
    FROM public.projects
    WHERE is_approved = TRUE
  ),
  university_counts AS (
    SELECT university, COUNT(*)::INTEGER AS project_count
    FROM approved
    GROUP BY university
  ),
  category_counts AS (
    SELECT category, COUNT(*)::INTEGER AS project_count
    FROM approved
    GROUP BY category
  )
  SELECT jsonb_build_object(
    'totalApproved', (SELECT COUNT(*)::INTEGER FROM approved),
    'contributorsCount', (
      SELECT COUNT(*)::INTEGER
      FROM approved
      WHERE looking_for_contributors = TRUE
    ),
    'featuredCount', (
      SELECT COUNT(*)::INTEGER
      FROM approved
      WHERE is_featured = TRUE
    ),
    'byUniversity', COALESCE(
      (SELECT jsonb_object_agg(university, project_count) FROM university_counts),
      '{}'::JSONB
    ),
    'byCategory', COALESCE(
      (SELECT jsonb_object_agg(category, project_count) FROM category_counts),
      '{}'::JSONB
    )
  );
$$;

REVOKE ALL ON FUNCTION public.get_archive_facets() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_archive_facets()
  TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
