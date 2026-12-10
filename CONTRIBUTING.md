# Contributing to Zakath-App

Thank you for helping. This guide covers the signed-in app at `app.zakath.online`. Organisation-wide guidance lives in the [Zakath Online contributing guide](https://github.com/Zakath-Online/.github/blob/main/CONTRIBUTING.md).

## Ground rules

- **No calculation logic in the app.** Every figure comes from [Zakath-Engine](https://github.com/Zakath-Online/Zakath-Engine), run in the browser.
- **No religious rulings in code or copy.** They belong in [Zakath-Methodologies](https://github.com/Zakath-Online/Zakath-Methodologies).
- **Financial values are always encrypted** before they reach the database ([ADR 0008](https://github.com/Zakath-Online/Zakath-Docs/blob/main/decisions/0008-encryption-of-stored-financial-data.md)). Never log them.
- **Every query is scoped to the signed-in user.** Use the helpers in `src/server/`, which take the user ID from the session.
- **Privacy first.** No analytics, trackers or third-party scripts.
- **No secrets in the repository.** Local secrets go in `.dev.vars`, which is ignored.

## Development workflow

1. Fork the repository and create a branch, for example `feat/annual-review`.
2. Install dependencies with `pnpm install` (Node.js 26, pnpm 12).
3. Copy `.dev.vars.example` to `.dev.vars` and fill it in (see the README).
4. Apply migrations to the local database: `pnpm db:migrate:local`.
5. Run `pnpm dev`, make your change with tests, then run `pnpm check`.
6. Commit using [Conventional Commits](https://www.conventionalcommits.org/) and open a pull request against `main`.

## Database changes

Edit `src/db/schema.ts`, then run `pnpm db:generate` and commit the generated migration in `drizzle/`. Never edit a migration that has been merged.

## Reporting issues

Use the issue forms. For security problems, follow [SECURITY.md](SECURITY.md) instead.
