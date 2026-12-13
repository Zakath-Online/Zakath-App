# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-13

Development preview. No methodology has completed scholarly review, so results are not authoritative.

### Added

- Accounts with email and password (verified email required) or Google, with optional two-step sign-in from an authenticator app.
- Profile with country, main currency and a Hijri Zakat year date, showing the next Gregorian date.
- Assets and debts entered once and encrypted before they are stored; gold and silver by weight or value, debts with an optional monthly repayment.
- Annual review from 30 days before the Zakat year date, with suggested debt balances and a kept record of each year's confirmed values.
- Calculation in the browser with Zakath-Engine on the confirmed values and the day's prices, entered by hand for now.
- Payments and history: due, paid and remaining, and a comparison with the previous year.
- Reminder emails 30, 7 and 1 day before the Zakat year date. They never contain amounts.
- Data export as JSON, or one year as CSV, and account deletion that shreds the encryption key first.
- Help requests with replies in the app and by email, handled in Diwan (Zakath-Admin).
- Import of figures from the zakath.online calculator, saved only after the user confirms.
