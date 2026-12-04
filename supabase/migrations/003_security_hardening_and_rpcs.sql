-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Project Lyceum migration 003: security hardening and scalable archive facets.

CREATE OR REPLACE FUNCTION public.guard_profile_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_user NOT IN ('postgres', 'service_role', 'supabase_admin') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.role := 'builder';
      NEW.created_at := NOW();
    ELSE
      NEW.created_at := OLD.created_at;

      IF public.is_admin() THEN
        IF (NEW.role = 'admin' AND OLD.role <> 'admin')
           OR (OLD.role = 'admin' AND NEW.role IS DISTINCT FROM OLD.role) THEN
          RAISE EXCEPTION 'BDFL protection: admin role changes require direct SQL.';
        END IF;
      ELSE
        NEW.role := OLD.role;
      END IF;
    END IF;
  END IF;

  NEW.username := LOWER(TRIM(NEW.username));
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.guard_and_index_project()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  is_database_actor BOOLEAN;
  is_trusted_actor BOOLEAN;
  substantive_change BOOLEAN;
BEGIN
  is_database_actor :=
    current_user IN ('postgres', 'service_role', 'supabase_admin');
  is_trusted_actor := is_database_actor OR public.is_staff();

  NEW.slug := LOWER(TRIM(NEW.slug));
  IF NEW.live_url IS NOT NULL AND TRIM(NEW.live_url) = '' THEN
    NEW.live_url := NULL;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NOT is_trusted_actor THEN
      NEW.is_approved := FALSE;
      NEW.moderation_status := 'pending';
      NEW.rejection_reason := NULL;
      NEW.reviewed_by := NULL;
      NEW.reviewed_at := NULL;
      NEW.is_featured := FALSE;
      NEW.upvote_count := 0;
    ELSIF NEW.is_approved THEN
      NEW.moderation_status := 'approved';
    ELSIF NEW.moderation_status = 'approved' THEN
      NEW.is_approved := TRUE;
    END IF;
  ELSE
    IF NOT is_database_actor THEN
      NEW.owner_id := OLD.owner_id;
      NEW.created_at := OLD.created_at;
    END IF;

    IF NOT is_trusted_actor THEN
      NEW.is_featured := OLD.is_featured;
      NEW.upvote_count := OLD.upvote_count;
      NEW.reviewed_by := OLD.reviewed_by;
      NEW.reviewed_at := OLD.reviewed_at;

      substantive_change :=
        NEW.title IS DISTINCT FROM OLD.title
        OR NEW.tagline IS DISTINCT FROM OLD.tagline
        OR NEW.description IS DISTINCT FROM OLD.description
        OR NEW.thumbnail_url IS DISTINCT FROM OLD.thumbnail_url
        OR NEW.repo_url IS DISTINCT FROM OLD.repo_url
        OR NEW.live_url IS DISTINCT FROM OLD.live_url
        OR NEW.university IS DISTINCT FROM OLD.university
        OR NEW.category IS DISTINCT FROM OLD.category
        OR NEW.tech_stack IS DISTINCT FROM OLD.tech_stack;

      IF OLD.moderation_status = 'rejected' THEN
        NEW.moderation_status := 'pending';
        NEW.is_approved := FALSE;
        NEW.rejection_reason := NULL;
      ELSIF OLD.is_approved AND substantive_change THEN
        NEW.is_approved := FALSE;
        NEW.is_featured := FALSE;
        NEW.moderation_status := 'pending';
        NEW.rejection_reason := NULL;
      ELSIF OLD.is_approved THEN
        NEW.is_approved := TRUE;
        NEW.moderation_status := OLD.moderation_status;
        NEW.rejection_reason := OLD.rejection_reason;
      ELSE
        NEW.is_approved := FALSE;
        NEW.moderation_status := 'pending';
        NEW.rejection_reason := NULL;
      END IF;
    ELSE
      IF NEW.moderation_status IS DISTINCT FROM OLD.moderation_status THEN
        NEW.is_approved := (NEW.moderation_status = 'approved');
        IF NEW.moderation_status = 'approved' THEN
          NEW.rejection_reason := NULL;
        END IF;
        NEW.reviewed_by := COALESCE(auth.uid(), NEW.reviewed_by);
        NEW.reviewed_at := NOW();
      ELSIF NEW.is_approved IS DISTINCT FROM OLD.is_approved THEN
        NEW.moderation_status :=
          CASE WHEN NEW.is_approved THEN 'approved' ELSE 'pending' END;
        IF NEW.is_approved THEN
          NEW.rejection_reason := NULL;
        END IF;
        NEW.reviewed_by := COALESCE(auth.uid(), NEW.reviewed_by);
        NEW.reviewed_at := NOW();
      END IF;
    END IF;
  END IF;

  NEW.search_vector :=
    setweight(to_tsvector('english', COALESCE(NEW.title, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.tagline, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(array_to_string(NEW.tech_stack, ' '), '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(NEW.category, '') || ' ' || COALESCE(NEW.university, '')), 'C') ||
    setweight(to_tsvector('english', COALESCE(array_to_string(NEW.needed_roles, ' '), '')), 'C') ||
    setweight(to_tsvector('english', COALESCE(NEW.description, '')), 'D');

  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP POLICY IF EXISTS "Owners and admins can delete projects" ON public.projects;
CREATE POLICY "Owners and admins can delete projects"
  ON public.projects FOR DELETE
  USING (
    public.is_admin()
    OR (auth.uid() = owner_id AND is_approved = FALSE)
  );

DROP POLICY IF EXISTS "Users and admins can delete thumbnails" ON storage.objects;
CREATE POLICY "Users and admins can delete thumbnails"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'project-thumbnails'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

CREATE OR REPLACE FUNCTION public.enforce_audit_log_actor()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  caller_role TEXT;
BEGIN
  IF current_user NOT IN ('postgres', 'service_role', 'supabase_admin') THEN
    SELECT role
      INTO caller_role
      FROM public.profiles
      WHERE id = auth.uid();

    IF caller_role IS NULL OR caller_role NOT IN ('admin', 'moderator') THEN
      RAISE EXCEPTION 'Only staff may create audit log entries.';
    END IF;

    NEW.actor_id := auth.uid();
    NEW.actor_role := caller_role;

    IF NEW.action NOT IN (
      'project_approved',
      'project_rejected',
      'project_unpublished',
      'project_featured',
      'project_unfeatured',
      'project_deleted',
      'role_promoted_moderator',
      'role_demoted_builder'
    ) THEN
      RAISE EXCEPTION 'Invalid admin audit action: %', NEW.action;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_audit_log_actor ON public.admin_audit_logs;
CREATE TRIGGER trg_enforce_audit_log_actor
  BEFORE INSERT ON public.admin_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.enforce_audit_log_actor();

REVOKE UPDATE, DELETE ON TABLE public.admin_audit_logs FROM anon, authenticated;

DROP POLICY IF EXISTS "Upvotes are publicly readable" ON public.project_upvotes;
DROP POLICY IF EXISTS "Users and staff can read upvotes" ON public.project_upvotes;
CREATE POLICY "Users and staff can read upvotes"
  ON public.project_upvotes FOR SELECT
  USING (auth.uid() = user_id OR public.is_staff());

REVOKE SELECT ON TABLE public.project_upvotes FROM anon;
GRANT SELECT ON TABLE public.project_upvotes TO authenticated;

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
GRANT EXECUTE ON FUNCTION public.get_archive_facets() TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
