# ElemamACC 2.0.0

ElemamACC is a bilingual (Arabic/English) accounting practice and self-assessment PWA. It provides accounting projects, original reference content, standalone exercises and workplace simulations. It is not a professional certificate, job qualification, or a substitute for standards, official sources, an accountant's review, or field experience.

## Principles

- Vanilla TypeScript with strict type checking, Vite and a PWA service worker; UI modules are loaded lazily.
- Monetary calculations use integer minor units. LYD exercises use three decimal places.
- JSON learning content is fetched on demand. The library offers an optional download for offline access.
- Construction, restaurant, hotel and healthcare case studies are available as separate practice; their results do not affect exam scores or readiness.
- Local storage is the default. Learners can export and import a JSON progress backup.
- Historical v1.0.0 attempts remain importable; new practice-only activities do not affect exam scores or readiness.
- Content is original and educational. The project does not claim USALI compliance and does not reproduce HFTP's protected tables.

## Development and checks

Requires Node.js 22 or later.

```sh
npm ci
npm run dev
npm run check
npm run budget
```

`npm run check` compiles the JSON validators, refreshes package hashes, type-checks, runs Vitest and builds the PWA. `npm run budget` follows the HTML entry through its startup imports and checks that initial JavaScript and CSS stay within 150 KB uncompressed; separately loaded views are excluded. The optional `npm run test:e2e` command is separate.

## Privacy and optional integrations

Training works without an account. Attempts and settings remain in the browser unless the learner explicitly chooses Google Drive sync. Site-owner integrations are optional and configured in `public/config.json`:

- `integrations.googleDriveClientId`: a public Google OAuth client ID for a web application. Configure the deployed origin in Google Cloud; never place a client secret in this repository. Sync requests only the `drive.appdata` scope and stores the learner's JSON backup in the application's private `appDataFolder`.
- `integrations.cloudflareAnalyticsToken`: enables Cloudflare Web Analytics when set. Leave empty to disable it.
- `integrations.feedbackUrl`: an HTTPS feedback destination. Leave empty to hide/disable feedback submission.

These settings are public site configuration, not secrets. Do not put credentials, private tokens, or learner data in the repository. Google Drive sync is user-initiated; nothing is uploaded merely by practicing.

## Accounting and legal scope

IFRS 18 applies to annual reporting periods beginning on or after 1 January 2027. Confirm requirements and effective dates against official publications before relying on any summary. Tax or legal rates need an official source and effective date; otherwise they must be labelled as hypothetical training assumptions. The zakat worksheet is an educational exercise, not a fatwa. Hotel service-charge treatment depends on contract and applicable law; the hotel practice case explicitly assumes collection for employees.

The accounting content should be reviewed by a qualified accountant before publication. Reference links may not have been live-verified when authored. Patient and business data in examples is fictitious.
