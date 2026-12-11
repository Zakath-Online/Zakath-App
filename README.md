<div align="center">

<h1>Hawl</h1>

<p><strong>Hawl, the signed-in Zakath Online app (repository Zakath-App): keep your Zakat records from one year to the next.</strong></p>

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

- **Accounts:** email and password (verified email required) or Google, through Firebase Authentication, with optional two-step sign-in from an authenticator app. Apple sign-in is planned.
- **Profile:** country, main currency and a Hijri Zakat year date, with the next Gregorian date shown.
- **What you own and owe:** add each item once (gold and silver by weight or value; debts with an optional monthly repayment). Everything is encrypted before it is stored.
- **Annual review:** from 30 days before the Zakat year date, confirm each item as the same, changed or gone. Debt balances are suggested from the repayments. The confirmed values are kept as that year's record.
- **Calculate:** Zakath-Engine runs in the browser on the confirmed values with the day's prices, which you type in until a price provider is added. Results can be saved to the year.
- **Payments and history:** record payments, see due, paid and remaining, and compare each year with the last.
- **Reminders:** emails 30, 7 and 1 day before the Zakat year date, sent by a daily cron trigger. They never contain amounts.
- **Your data:** download everything as JSON or a year as CSV; delete the account, which shreds the encryption key first.
- **Help:** ask a question or report a problem; replies from the team arrive in the app and by email. Requests are handled in [Diwan](https://github.com/Zakath-Online/Zakath-Admin).
- **Import:** figures from the calculator on zakath.online arrive in the URL fragment of `/import` and are saved only after you confirm.

## Privacy

Financial values are encrypted with a per-user key before they are stored ([ADR 0008](https://github.com/Zakath-Online/Zakath-Docs/blob/main/decisions/0008-encryption-of-stored-financial-data.md)). Calculation runs in the browser with [Zakath-Engine](https://github.com/Zakath-Online/Zakath-Engine). No analytics. See [ADR 0006](https://github.com/Zakath-Online/Zakath-Docs/blob/main/decisions/0006-accounts-and-server-side-storage.md) and the [threat model](https://github.com/Zakath-Online/Zakath-Docs/blob/main/architecture/threat-model.md).

## Stack

Next.js 16 on the Cloudflare Workers free tier (OpenNext), Firebase Authentication and Firestore on the free Spark plan, Tailwind CSS 4, Vitest ([ADR 0010](https://github.com/Zakath-Online/Zakath-Docs/blob/main/decisions/0010-firebase-auth-and-firestore-on-free-tiers.md)).

The server talks to Firebase over its REST APIs (`src/firebase/`), because the Firebase Admin SDK does not run on Workers. The browser never loads a Firebase SDK. Firestore rules, indexes and the data model live in [Zakath-Firebase](https://github.com/Zakath-Online/Zakath-Firebase).

## Local development

Local development runs against the Firebase emulators, so it needs no Firebase project.

```sh
pnpm install
cp .dev.vars.example .dev.vars   # then set DATA_ENCRYPTION_KEY: openssl rand -base64 32
pnpm emulators                    # Auth on 9099, Firestore on 8080 (needs Java 21)
pnpm dev
```

The Auth emulator does not send email: verification and reset links are listed at `http://127.0.0.1:9099/emulator/v1/projects/demo-zakath/oobCodes`. Google sign-in appears only when its client ID and secret are set.

`pnpm test` runs the unit tests. `pnpm test:emulators` runs the Firebase integration tests against the running emulators.

## Deploying

Cloudflare Workers Builds is connected to this repository: every merge to `main` builds with `npx opennextjs-cloudflare build` and deploys with `npx opennextjs-cloudflare deploy` (Node 26, set by the `NODE_VERSION` build variable). Secrets stay on the Worker and are not needed at build time. The steps below are for the first deployment or a manual one.

Everything stays on free plans. One-time setup:

1. Set up the Firebase projects as described in [Zakath-Firebase](https://github.com/Zakath-Online/Zakath-Firebase#setting-up-the-firebase-projects), and deploy its rules and indexes.
2. In `wrangler.jsonc`, set `FIREBASE_PROJECT_ID` and `FIREBASE_API_KEY` (Firebase console > Project settings > the Hawl web app).
3. `wrangler secret put` for `FIREBASE_SERVICE_ACCOUNT` (the service-account key JSON), `DATA_ENCRYPTION_KEY`, `CRON_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `RESEND_API_KEY`. Keep a copy of `DATA_ENCRYPTION_KEY` in the password manager: losing it makes stored data unreadable. Daily reminders are started by the `Reminders` GitHub Action, which posts to `/internal/reminders` with the repository secret `HAWL_CRON_SECRET` (the same value as `CRON_SECRET`); the free Workers plan's five cron triggers per account are spent elsewhere.
4. Google sign-in: use the web client Firebase created for the Google provider (Google Cloud Console > Credentials), and add `https://app.zakath.online/api/auth/google/callback` as an authorised redirect URI.
5. In Resend, verify `zakath.online` as a sending domain (SPF and DKIM). The free tier covers reminders and support replies.
6. `pnpm deploy`, or connect Workers Builds to deploy on every merge to `main`. The daily reminder cron (`0 6 * * *`) is part of `wrangler.jsonc`.

## Licence

[Apache-2.0](LICENSE).
