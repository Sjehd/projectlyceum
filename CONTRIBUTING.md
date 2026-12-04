# Contributing to Project Lyceum

Project Lyceum welcomes Sri Lankan university students, independent makers, and open-source contributors. Contributions should help builders show what they have made and help others join in.

## Local setup

Follow the [README local development guide](README.md#local-development): install dependencies, configure `.env.local`, start Supabase, apply migrations and seed data, and run the application. Do not commit credentials, local environment files, or generated secrets.

## Contribution workflow

1. Check existing issues and discussions before starting significant work. For a substantial change, open an issue first to agree on scope.
2. Create a focused branch using a descriptive name, such as `feat/profile-links`, `fix/archive-pagination`, or `docs/contributor-guide`.
3. Make a small, reviewable change and add or update focused tests when behavior changes.
4. Use Conventional Commit messages, for example `feat: add builder profile links` or `fix: preserve archive filters`.
5. Before opening a pull request, run `npm run typecheck`, `npm run lint`, and `npm run build`. Include the results and any relevant screenshots or reproduction steps.
6. Keep pull requests focused and explain the problem, solution, and how the change was checked. Maintainers may request revisions or decline changes that conflict with project goals.

## Design and accessibility

The interface follows the **Monochrome Stone & Marble** design system:

- Use semantic theme tokens for backgrounds, text, borders, and focus states. Avoid raw off-palette Tailwind colors except for restrained semantic error states.
- Keep the palette monochrome: deep obsidian `#0A0A0B`, card `#0E0E10`, hairline border `#1F1F23`, muted text `#A1A1AA`, and alabaster primary `#FAFAFA`.
- Use Cinzel only for the brand mark and major editorial headings, Inter for interface and body text, and JetBrains Mono for badges, handles, and metadata.
- Align layouts to `max-w-7xl`, support 320px mobile widths, and prefer crisp `rounded-md` or `rounded-sm` surfaces over heavy shadows or decorative glass effects.
- Preserve keyboard operation, visible focus, meaningful labels, semantic landmarks, and reduced horizontal overflow.

## Dependency and cost discipline

Prefer existing platform features and dependencies. New runtime packages need a clear product or security justification and must preserve the $0-cost production target. Do not add services or features that require a paid tier without explicit maintainer approval.

## Review and governance

All contributions are subject to review under the project's [BDFL governance](GOVERNANCE.md). Maintainers retain final merge authority. By contributing, you agree that your contributions are offered under the project's GNU AGPL-3.0 license.
