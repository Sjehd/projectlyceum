-- SPDX-License-Identifier: AGPL-3.0
-- Project Lyceum local development seed data.
--
-- Supabase applies this file during `supabase db reset`. It is safe when the
-- local auth.users table is empty: no rows are inserted unless a profile
-- already exists. The sample projects are unapproved and use placeholder URLs.
-- Delete the rows with slugs beginning `local-seed-` before using a local DB
-- for a production-like review.

DO $$
DECLARE
  seed_owner_id UUID;
BEGIN
  SELECT id
    INTO seed_owner_id
    FROM public.profiles
    ORDER BY created_at ASC
    LIMIT 1;

  IF seed_owner_id IS NULL THEN
    RAISE NOTICE 'Skipping Project Lyceum sample seed: no local profile exists.';
    RETURN;
  END IF;

  INSERT INTO public.projects (
    slug,
    owner_id,
    title,
    tagline,
    description,
    thumbnail_url,
    repo_url,
    university,
    category,
    tech_stack,
    looking_for_contributors,
    needed_roles,
    contact_channel,
    is_approved,
    moderation_status
  )
  VALUES
    (
      'local-seed-lanka-transit',
      seed_owner_id,
      'Lanka Transit Explorer',
      'A sample open-data transit planner for Sri Lanka.',
      'Local seed sample for testing project cards and moderation workflows. Replace this description and the placeholder repository URL with a real project before publishing.',
      'https://example.com/local-seed-lanka-transit.webp',
      'https://github.com/example/lanka-transit',
      'uom',
      'Web',
      ARRAY['TypeScript', 'Next.js', 'PostgreSQL'],
      TRUE,
      ARRAY['Frontend', 'Backend'],
      'https://github.com/example/lanka-transit/discussions',
      FALSE,
      'pending'
    ),
    (
      'local-seed-campus-climate',
      seed_owner_id,
      'Campus Climate Ledger',
      'A sample dashboard for campus sustainability metrics.',
      'Local seed sample for testing archive metadata and project editing. This record remains pending and is not visible in the public archive.',
      'https://example.com/local-seed-campus-climate.webp',
      'https://github.com/example/campus-climate-ledger',
      'ucsc',
      'AI / ML',
      ARRAY['Python', 'FastAPI', 'PostgreSQL'],
      FALSE,
      ARRAY[]::TEXT[],
      NULL,
      FALSE,
      'pending'
    )
  ON CONFLICT (slug) DO NOTHING;
END;
$$;
