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

## Cloudflare Workers deployment

The production adapter uses `@opennextjs/cloudflare` with `defineCloudflareConfig({})`, so it intentionally does not require paid R2 incremental-cache bindings or a payment method.

Before the first deploy, set the Supabase and public site variables in Cloudflare Workers. Then run:

```bash
npm run preview
npm run deploy
```

`npm run preview` builds the OpenNext worker and starts a local Wrangler preview. `npm run deploy` builds and deploys it to the configured Cloudflare worker.

## Governance and license

Project Lyceum is community-developed under a BDFL governance model. The founder retains final authority over production infrastructure, database access, permanent deletion, staff roles, and project merges. See [GOVERNANCE.md](GOVERNANCE.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

This project is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. See [LICENSE](LICENSE).
