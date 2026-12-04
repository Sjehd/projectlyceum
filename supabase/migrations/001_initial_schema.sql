-- ============================================================================
-- PROJECT LYCEUM — PRODUCTION DATABASE SCHEMA (PostgreSQL + Supabase RLS)
-- Governance: GNU AGPL-3.0 open source with BDFL production moderation
-- ============================================================================

-- 0. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. CORE TABLES
-- ============================================================================

-- 1.1 Profiles (Synced automatically with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE NOT NULL CHECK (username ~ '^[a-z0-9][a-z0-9_-]{1,38}[a-z0-9]$'),
  full_name TEXT,
  bio TEXT CHECK (bio IS NULL OR char_length(bio) <= 280),
  avatar_url TEXT,
  university TEXT NOT NULL DEFAULT 'independent',
  github_url TEXT,
  linkedin_url TEXT,
  website_url TEXT,
  role TEXT NOT NULL DEFAULT 'builder' CHECK (role IN ('builder', 'moderator', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.2 Projects (Core Showcase & Collaboration Entity)
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  owner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,

  -- Core Metadata
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 80),
  tagline TEXT NOT NULL CHECK (char_length(trim(tagline)) BETWEEN 8 AND 140),
  description TEXT NOT NULL CHECK (char_length(trim(description)) >= 20),
  thumbnail_url TEXT NOT NULL,
  repo_url TEXT NOT NULL CHECK (repo_url ~ '^https?://'),
  live_url TEXT CHECK (live_url IS NULL OR live_url = '' OR live_url ~ '^https?://'),

  -- Classification & Tech
  university TEXT NOT NULL DEFAULT 'independent',
  category TEXT NOT NULL,
  tech_stack TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(tech_stack) <= 12),

  -- Optional Cached GitHub Metadata (Prevents GitHub API rate-limit issues)
  github_stars INT NOT NULL DEFAULT 0 CHECK (github_stars >= 0),
  license TEXT,

  -- Collaboration & Recruiting
  looking_for_contributors BOOLEAN NOT NULL DEFAULT FALSE,
  needed_roles TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(needed_roles) <= 8),
  contact_channel TEXT CHECK (contact_channel IS NULL OR char_length(contact_channel) <= 200),

  -- BDFL Moderation & Metrics
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  moderation_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT CHECK (rejection_reason IS NULL OR char_length(rejection_reason) <= 500),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  upvote_count INT NOT NULL DEFAULT 0 CHECK (upvote_count >= 0),

  -- Full-Text Search Document (Auto-maintained via trigger)
  search_vector TSVECTOR,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.3 Project Upvotes (Strictly 1 vote per authenticated user per project)
CREATE TABLE IF NOT EXISTS public.project_upvotes (
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (project_id, user_id)
);

-- ============================================================================
-- 2. PERFORMANCE INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_profiles_university
  ON public.profiles (university);

CREATE INDEX IF NOT EXISTS idx_projects_public_feed
  ON public.projects (is_featured DESC, created_at DESC)
  WHERE is_approved = TRUE;

CREATE INDEX IF NOT EXISTS idx_projects_owner
  ON public.projects (owner_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_projects_moderation_queue
  ON public.projects (moderation_status, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_projects_university
  ON public.projects (university)
  WHERE is_approved = TRUE;

CREATE INDEX IF NOT EXISTS idx_projects_category
  ON public.projects (category)
  WHERE is_approved = TRUE;

CREATE INDEX IF NOT EXISTS idx_projects_contributors
  ON public.projects (looking_for_contributors)
  WHERE is_approved = TRUE;

CREATE INDEX IF NOT EXISTS idx_projects_search_vector
  ON public.projects USING GIN (search_vector);

CREATE INDEX IF NOT EXISTS idx_upvotes_user
  ON public.project_upvotes (user_id);

-- ============================================================================
-- 3. SECURITY HELPER FUNCTIONS (Zero RLS Recursion)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('admin', 'moderator')
  );
$$;

-- ============================================================================
-- 4. TRIGGERS & BUSINESS LOGIC GUARDS
-- ============================================================================

-- 4.1 Auto-create Profile on GitHub / Google OAuth Sign-up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  raw_handle TEXT;
  clean_handle TEXT;
  final_username TEXT;
  provider_name TEXT;
  github_handle TEXT;
  avatar TEXT;
  display_name TEXT;
BEGIN
  provider_name := COALESCE(NEW.raw_app_meta_data->>'provider', '');
  github_handle := NEW.raw_user_meta_data->>'user_name';

  raw_handle := COALESCE(
    github_handle,
    NEW.raw_user_meta_data->>'preferred_username',
    SPLIT_PART(COALESCE(NEW.email, ''), '@', 1),
    'builder'
  );

  -- Sanitize to lowercase alphanumeric + hyphens/underscores
  clean_handle := LOWER(REGEXP_REPLACE(raw_handle, '[^a-z0-9_-]', '', 'g'));
  clean_handle := TRIM(BOTH '-_' FROM clean_handle);

  IF char_length(clean_handle) < 3 THEN
    clean_handle := 'builder';
  END IF;

  clean_handle := LEFT(clean_handle, 30);
  final_username := clean_handle;

  -- Resolve username collisions cleanly without failing auth signup
  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = final_username) THEN
    final_username := LEFT(clean_handle, 24) || '-' || SUBSTRING(NEW.id::TEXT, 1, 5);
  END IF;

  display_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    clean_handle
  );

  -- Handles both GitHub (avatar_url) and Google (avatar_url / picture)
  avatar := COALESCE(
    NEW.raw_user_meta_data->>'avatar_url',
    NEW.raw_user_meta_data->>'picture'
  );

  INSERT INTO public.profiles (
    id,
    username,
    full_name,
    avatar_url,
    github_url
  )
  VALUES (
    NEW.id,
    final_username,
    display_name,
    avatar,
    CASE
      WHEN provider_name = 'github' AND github_handle IS NOT NULL
      THEN 'https://github.com/' || github_handle
      ELSE NULL
    END
  )
  ON CONFLICT (id) DO UPDATE SET
    avatar_url = COALESCE(public.profiles.avatar_url, EXCLUDED.avatar_url),
    full_name = COALESCE(public.profiles.full_name, EXCLUDED.full_name),
    github_url = COALESCE(public.profiles.github_url, EXCLUDED.github_url),
    updated_at = NOW();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4.2 Guard Profile Columns (Prevents role self-escalation via API)
-- Runs as SECURITY INVOKER so postgres / service_role SQL Editor updates work cleanly.
CREATE OR REPLACE FUNCTION public.guard_profile_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_user NOT IN ('postgres', 'service_role', 'supabase_admin')
     AND NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.role := 'builder';
    ELSIF TG_OP = 'UPDATE' THEN
      NEW.role := OLD.role;
      NEW.created_at := OLD.created_at;
    END IF;
  END IF;

  NEW.username := LOWER(TRIM(NEW.username));
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_columns ON public.profiles;
CREATE TRIGGER trg_guard_profile_columns
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_columns();

-- 4.3 Guard Project Moderation, Sync is_approved <-> moderation_status & Build Search Vector
CREATE OR REPLACE FUNCTION public.guard_and_index_project()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  is_trusted_actor BOOLEAN;
BEGIN
  is_trusted_actor :=
    (current_user IN ('postgres', 'service_role', 'supabase_admin'))
    OR public.is_staff();

  -- Normalize slug & empty strings
  NEW.slug := LOWER(TRIM(NEW.slug));
  IF NEW.live_url IS NOT NULL AND TRIM(NEW.live_url) = '' THEN
    NEW.live_url := NULL;
  END IF;

  IF NOT is_trusted_actor THEN
    IF TG_OP = 'INSERT' THEN
      NEW.is_approved := FALSE;
      NEW.moderation_status := 'pending';
      NEW.rejection_reason := NULL;
      NEW.reviewed_by := NULL;
      NEW.reviewed_at := NULL;
      NEW.is_featured := FALSE;
      NEW.upvote_count := 0;
    ELSIF TG_OP = 'UPDATE' THEN
      -- Lock moderation & counter fields from client tampering
      NEW.is_approved := OLD.is_approved;
      NEW.moderation_status := OLD.moderation_status;
      NEW.rejection_reason := OLD.rejection_reason;
      NEW.reviewed_by := OLD.reviewed_by;
      NEW.reviewed_at := OLD.reviewed_at;
      NEW.is_featured := OLD.is_featured;
      NEW.upvote_count := OLD.upvote_count;
      NEW.owner_id := OLD.owner_id;
      NEW.created_at := OLD.created_at;
    END IF;
  ELSE
    -- Staff / BDFL synchronization between moderation_status and is_approved
    IF TG_OP = 'INSERT' THEN
      IF NEW.is_approved = TRUE THEN
        NEW.moderation_status := 'approved';
      ELSIF NEW.moderation_status = 'approved' THEN
        NEW.is_approved := TRUE;
      END IF;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.moderation_status IS DISTINCT FROM OLD.moderation_status THEN
        NEW.is_approved := (NEW.moderation_status = 'approved');
        IF NEW.moderation_status = 'approved' THEN
          NEW.rejection_reason := NULL;
        END IF;
        NEW.reviewed_by := COALESCE(auth.uid(), NEW.reviewed_by);
        NEW.reviewed_at := NOW();
      ELSIF NEW.is_approved IS DISTINCT FROM OLD.is_approved THEN
        NEW.moderation_status := CASE WHEN NEW.is_approved THEN 'approved' ELSE 'pending' END;
        IF NEW.is_approved THEN
          NEW.rejection_reason := NULL;
        END IF;
        NEW.reviewed_by := COALESCE(auth.uid(), NEW.reviewed_by);
        NEW.reviewed_at := NOW();
      END IF;
    END IF;
  END IF;

  -- Maintain Full-Text Search Vector automatically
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

DROP TRIGGER IF EXISTS trg_guard_project_moderation ON public.projects;
DROP TRIGGER IF EXISTS trg_guard_and_index_project ON public.projects;
CREATE TRIGGER trg_guard_and_index_project
  BEFORE INSERT OR UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.guard_and_index_project();

-- 4.4 Atomic Upvote Counter Synchronization (SECURITY DEFINER bypasses user lock safely)
CREATE OR REPLACE FUNCTION public.sync_project_upvote_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.projects
    SET upvote_count = upvote_count + 1
    WHERE id = NEW.project_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.projects
    SET upvote_count = GREATEST(0, upvote_count - 1)
    WHERE id = OLD.project_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_project_upvote_count ON public.project_upvotes;
CREATE TRIGGER trg_sync_project_upvote_count
  AFTER INSERT OR DELETE ON public.project_upvotes
  FOR EACH ROW EXECUTE FUNCTION public.sync_project_upvote_count();

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_upvotes ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
DROP POLICY IF EXISTS "Profiles are publicly readable" ON public.profiles;
CREATE POLICY "Profiles are publicly readable"
  ON public.profiles FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can update own profile (excluding role)" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- Projects Policies
DROP POLICY IF EXISTS "Approved projects are public; owners & admins see pending" ON public.projects;
CREATE POLICY "Approved projects are public; owners & admins see pending"
  ON public.projects FOR SELECT
  USING (
    is_approved = TRUE
    OR auth.uid() = owner_id
    OR public.is_staff()
  );

DROP POLICY IF EXISTS "Authenticated users can submit projects" ON public.projects;
CREATE POLICY "Authenticated users can submit projects"
  ON public.projects FOR INSERT
  WITH CHECK (
    auth.uid() = owner_id
    AND (is_approved = FALSE OR public.is_staff())
  );

DROP POLICY IF EXISTS "Owners and admins can update projects" ON public.projects;
CREATE POLICY "Owners and admins can update projects"
  ON public.projects FOR UPDATE
  USING (auth.uid() = owner_id OR public.is_staff())
  WITH CHECK (auth.uid() = owner_id OR public.is_staff());

DROP POLICY IF EXISTS "Owners and admins can delete projects" ON public.projects;
CREATE POLICY "Owners and admins can delete projects"
  ON public.projects FOR DELETE
  USING (auth.uid() = owner_id OR public.is_staff());

-- Upvotes Policies (Only approved projects can be upvoted)
DROP POLICY IF EXISTS "Upvotes are publicly readable" ON public.project_upvotes;
CREATE POLICY "Upvotes are publicly readable"
  ON public.project_upvotes FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can upvote" ON public.project_upvotes;
CREATE POLICY "Authenticated users can upvote"
  ON public.project_upvotes FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.projects
      WHERE id = project_id AND is_approved = TRUE
    )
  );

DROP POLICY IF EXISTS "Users can remove own upvote" ON public.project_upvotes;
CREATE POLICY "Users can remove own upvote"
  ON public.project_upvotes FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- 6. STORAGE BUCKET & OBJECT POLICIES (Thumbnails: Max 2MB, WebP/PNG/JPG)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'project-thumbnails',
  'project-thumbnails',
  TRUE,
  2097152,
  ARRAY['image/webp', 'image/png', 'image/jpeg']
)
ON CONFLICT (id) DO UPDATE SET
  public = TRUE,
  file_size_limit = 2097152,
  allowed_mime_types = ARRAY['image/webp', 'image/png', 'image/jpeg'];

DROP POLICY IF EXISTS "Thumbnails are publicly accessible" ON storage.objects;
CREATE POLICY "Thumbnails are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'project-thumbnails');

DROP POLICY IF EXISTS "Authenticated users can upload thumbnails to own folder" ON storage.objects;
CREATE POLICY "Authenticated users can upload thumbnails to own folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'project-thumbnails'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update own thumbnails" ON storage.objects;
CREATE POLICY "Users can update own thumbnails"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'project-thumbnails'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_staff()
    )
  );

DROP POLICY IF EXISTS "Users and staff can delete thumbnails" ON storage.objects;
CREATE POLICY "Users and staff can delete thumbnails"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'project-thumbnails'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_staff()
    )
  );

-- ============================================================================
-- 7. BACKFILL ANY USERS WHO ALREADY LOGGED IN BEFORE THIS MIGRATION RAN
-- ============================================================================

INSERT INTO public.profiles (id, username, full_name, avatar_url, github_url)
SELECT
  u.id,
  CASE
    WHEN char_length(
      TRIM(BOTH '-_' FROM LOWER(REGEXP_REPLACE(
        COALESCE(
          u.raw_user_meta_data->>'user_name',
          u.raw_user_meta_data->>'preferred_username',
          SPLIT_PART(COALESCE(u.email, ''), '@', 1),
          'builder'
        ), '[^a-z0-9_-]', '', 'g'
      )))
    ) >= 3
    THEN LEFT(
      TRIM(BOTH '-_' FROM LOWER(REGEXP_REPLACE(
        COALESCE(
          u.raw_user_meta_data->>'user_name',
          u.raw_user_meta_data->>'preferred_username',
          SPLIT_PART(COALESCE(u.email, ''), '@', 1),
          'builder'
        ), '[^a-z0-9_-]', '', 'g'
      ))), 24
    ) || '-' || SUBSTRING(u.id::TEXT, 1, 5)
    ELSE 'builder-' || SUBSTRING(u.id::TEXT, 1, 5)
  END AS username,
  COALESCE(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', 'Builder'),
  COALESCE(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture'),
  CASE
    WHEN u.raw_app_meta_data->>'provider' = 'github' AND u.raw_user_meta_data->>'user_name' IS NOT NULL
    THEN 'https://github.com/' || (u.raw_user_meta_data->>'user_name')
    ELSE NULL
  END
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;


-- 1. Schema Usage Permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- 2. Profiles Table Grants (RLS still restricts edits strictly to row owner / admin)
GRANT SELECT ON TABLE public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT ALL ON TABLE public.profiles TO service_role;

-- 3. Projects Table Grants (RLS & BDFL Trigger still enforce moderation security)
GRANT SELECT ON TABLE public.projects TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.projects TO authenticated;
GRANT ALL ON TABLE public.projects TO service_role;

-- 4. Upvotes Table Grants (RLS restricts to 1 vote per user on approved projects)
GRANT SELECT ON TABLE public.project_upvotes TO anon;
GRANT SELECT, INSERT, DELETE ON TABLE public.project_upvotes TO authenticated;
GRANT ALL ON TABLE public.project_upvotes TO service_role;

-- 5. Security Helper Functions & Sequences
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_staff() TO anon, authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

-- 6. Reload Supabase PostgREST Schema Cache immediately
NOTIFY pgrst, 'reload schema';