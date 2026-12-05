# Project Lyceum

**Start Before You’re Ready.**

Project Lyceum is a curated, permanent showcase and contributor-recruitment platform for Sri Lankan university student builders—from UCSC, UoM, UoP, SLIIT, IIT, NSBM, KDU, USJ, UoK, UoR, RUSL, SUSL and beyond—and independent makers.

## What it offers

- **Curated Archive:** Discover student-built projects, browse by university or category, and find featured work.
- **GitHub repository sync:** Import repository details into a project submission in one click.
- **Optimized project media:** Compress project thumbnails to WebP in the browser before upload.
- **Builder profiles:** Find each maker at `/@username`, with their published projects and links.
- **Contributor recruitment:** Find projects seeking collaborators and the roles they need.
- **Governance console:** Admins and moderators curate submissions; an append-only audit trail records staff actions.

## Technology

The application uses Next.js 16.5 App Router, React 19, TypeScript, Tailwind CSS v4, and Supabase (PostgreSQL, Row Level Security, Auth, and Storage). The deployment target is Cloudflare using its Next.js-compatible runtime. Supabase and Cloudflare free-tier usage is the project's intended $0-cost baseline; actual limits and usage should be monitored.

## Local development

### Requirements

- Node.js supported by Next.js 16.5
- npm
- Docker, for the local Supabase stack
- Supabase CLI (available through the project's dev dependency)

### Setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`, and `GITHUB_TOKEN` as needed. Do not commit `.env.local`.
3. Start the local Supabase services with `npx supabase start`.
4. Apply migrations `001_initial_schema.sql` through `004_repair_archive_facets_and_audit_schema.sql` and load `supabase/seed.sql` with `npx supabase db reset`. The seed inserts sample, unapproved projects only after a local profile exists; sign in once, then rerun the reset if you want sample records.
5. Configure GitHub and Google OAuth providers in Supabase if you want to test social sign-in. Set provider callback URLs in the provider consoles and Supabase Auth settings.
6. Start the app using `npm run dev`, then open `http://localhost:3000`.

To grant a local development account the admin role, first create that account and identify its username. Then, using the local Supabase SQL editor or a database-owner connection, run:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE username = 'your-local-username';
```

Never use this development procedure to grant production roles. Production role assignment remains under the founder/BDFL's direct database authority.

### Applying production database migrations

When deploying to a remote Supabase project, link the CLI to the intended project and apply the checked-in migrations before deploying application code:

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

In particular, migrations `002` through `004` create the staff audit log, archive facets RPC, and PostgREST schema-cache refresh needed by the admin and archive pages. Do not rely on application deployment to apply database migrations automatically.

### Verification

```bash
npm run typecheck
npm run lint
npm run build
```

## Deploying to Cloudflare Workers ($0 Free Tier)

The OpenNext adapter uses `defineCloudflareConfig({})` and does not configure R2 buckets or paid bindings. Cloudflare Workers and Supabase free-tier limits still apply; monitor usage in both dashboards.

1. In Cloudflare, create a Worker named `projectlyceum` and configure these Worker environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL` (required)
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (required)
   - `NEXT_PUBLIC_SITE_URL` (required; use the production custom domain or `https://projectlyceum.<account>.workers.dev`)
   - `GITHUB_TOKEN` (optional; enables GitHub repository import)
   - `DISCORD_WEBHOOK_URL` (optional; sends moderation submission alerts)
2. In Supabase, open **Authentication → URL Configuration**. Set **Site URL** to the production site URL. Add the exact application callback URL `https://<your-production-host>/auth/callback` to **Redirect URLs**. Add `http://localhost:3000/auth/callback` for local OAuth development and add the Worker preview hostname only if you will test OAuth there.
3. In **Authentication → Providers**, enable GitHub and/or Google and register Supabase's provider callback URL (`https://<project-ref>.supabase.co/auth/v1/callback`) with each OAuth provider. The provider redirects to Supabase; Supabase then redirects to the allowed application callback URL above.
4. Apply the pending Supabase migrations before deploying application changes:

   ```bash
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   ```

5. From the repository, build and preview the Worker, then deploy:

   ```bash
   npm run cf:build
   npm run cf:preview
   npm run cf:deploy
   ```

   `cf:preview` serves the already-built OpenNext output through Wrangler. Deploying through GitHub Actions requires Cloudflare API credentials configured as repository secrets; a local `cf:deploy` uses Wrangler's Cloudflare login.

6. After DNS/custom-domain setup, set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS origin and make sure that same origin's `/auth/callback` is in Supabase's Redirect URLs.

### GitHub branch protection

In the repository's **Settings → Rules → Rulesets** (or **Branches → Branch protection rules**), protect `main`: require pull requests, require the CI Verification status checks (`Typecheck, Lint & Build`), require branches to be up to date if desired, and block force pushes/deletions. Keep merge and production database authority with the founder/BDFL.

## Governance and license

Project Lyceum is community-developed under a BDFL governance model. The founder retains final authority over production infrastructure, database access, permanent deletion, staff roles, and project merges. See [GOVERNANCE.md](GOVERNANCE.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

This project is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. See [LICENSE](LICENSE).
