-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Keep public project metadata and storage updates within the moderation model.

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
  IF NEW.repo_url IS NOT NULL AND TRIM(NEW.repo_url) = '' THEN
    NEW.repo_url := NULL;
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
      NEW.slug := OLD.slug;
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
        OR NEW.tech_stack IS DISTINCT FROM OLD.tech_stack
        OR NEW.github_stars IS DISTINCT FROM OLD.github_stars
        OR NEW.license IS DISTINCT FROM OLD.license
        OR NEW.looking_for_contributors IS DISTINCT FROM OLD.looking_for_contributors
        OR NEW.needed_roles IS DISTINCT FROM OLD.needed_roles
        OR NEW.contact_channel IS DISTINCT FROM OLD.contact_channel;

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

DROP POLICY IF EXISTS "Users can update own thumbnails" ON storage.objects;
CREATE POLICY "Users and admins can update thumbnails"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'project-thumbnails'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  )
  WITH CHECK (
    bucket_id = 'project-thumbnails'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

NOTIFY pgrst, 'reload schema';
