<div align="center">

<h1>Zakath-App</h1>

<p><strong>The signed-in Zakath Online app: keep your Zakat records from one year to the next.</strong></p>

<p>
  <a href="https://github.com/Zakath-Online/Zakath-App/actions/workflows/ci.yml"><img src="https://github.com/Zakath-Online/Zakath-App/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-Apache--2.0-0f5132" alt="Licence: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/status-pre--release-c9a227" alt="Status: pre-release">
</p>

<p>
  <a href="https://app.zakath.online"><strong>app.zakath.online</strong></a> ·
  <a href="https://zakath.online">zakath.online</a> ·
  <a href="https://docs.zakath.online">Documentation</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="SECURITY.md">Security</a>
</p>

</div>

---

> [!IMPORTANT]
> **Preview software.** No calculation methodology has completed scholarly review, so the app does not show an amount due. Zakath Online does not issue religious rulings.

## What it does

[Zakath-Web](https://github.com/Zakath-Online/Zakath-Web) at `zakath.online` is the account-free calculator. This app is for people who want their records kept:

- **Accounts:** email and password (verified email required) or Google. Apple sign-in is planned.
- **Profile:** country, main currency and a Hijri Zakat year date, with the next Gregorian date shown.
- **What you own and owe:** add each item once (gold and silver by weight or value; debts with an optional monthly repayment). Everything is encrypted before it is stored.
- **Annual review:** from 30 days before the Zakat year date, confirm each item as the same, changed or gone. Debt balances are suggested from the repayments. The confirmed values are kept as that year's record.
- **Calculate:** Zakath-Engine runs in the browser on the confirmed values with the day's prices, which you type in until a price provider is added. Results can be saved to the year.
- **Payments and history:** record payments, see due, paid and remaining, and compare each year with the last.
- **Reminders:** emails 30, 7 and 1 day before the Zakat year date, sent by a daily cron trigger. They never contain amounts.
- **Your data:** download everything as JSON or a year as CSV; delete the account, which shreds the encryption key first.
- **Import:** figures from the calculator on zakath.online arrive in the URL fragment of `/import` and are saved only after you confirm.

## Privacy

Financial values are encrypted with a per-user key before they are stored ([ADR 0008](https://github.com/Zakath-Online/Zakath-Docs/blob/main/decisions/0008-encryption-of-stored-financial-data.md)). Calculation runs in the browser with [Zakath-Engine](https://github.com/Zakath-Online/Zakath-Engine). No analytics. See [ADR 0006](https://github.com/Zakath-Online/Zakath-Docs/blob/main/decisions/0006-accounts-and-server-side-storage.md) and the [threat model](https://github.com/Zakath-Online/Zakath-Docs/blob/main/architecture/threat-model.md).

## Stack

Next.js 16 on Cloudflare Workers (OpenNext), Cloudflare D1 with Drizzle ORM, [Better Auth](https://www.better-auth.com/), Tailwind CSS 4, Vitest.

## Local development

```sh
pnpm install
cp .dev.vars.example .dev.vars   # then fill in the two secrets
pnpm db:migrate:local
pnpm dev
```

Generate each secret with `openssl rand -base64 32`. Without `RESEND_API_KEY`, verification and reset links are printed to the dev server's console. Google sign-in appears only when its client ID and secret are set.

## Deploying

One-time setup in Cloudflare:

1. `wrangler d1 create zakath-app` and put the printed id in `wrangler.jsonc`.
2. `pnpm db:migrate:remote`.
3. `wrangler secret put` for `BETTER_AUTH_SECRET`, `DATA_ENCRYPTION_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `RESEND_API_KEY`. Keep a copy of `DATA_ENCRYPTION_KEY` in the password manager: losing it makes stored data unreadable.
4. In Google Cloud Console, add `https://app.zakath.online/api/auth/callback/google` as a redirect URI.
5. In Resend, verify `zakath.online` as a sending domain (SPF and DKIM).
6. `pnpm deploy`, or connect Workers Builds to deploy on every merge to `main`. The daily reminder cron (`0 6 * * *`) is part of `wrangler.jsonc`.

## Licence

[Apache-2.0](LICENSE).
