# GoGetIt

**Turn your 2027 goals into a realistic plan and one small task a day.**

GoGetIt is a web app (installable as a PWA) with a WhatsApp coach. A person answers a short intake about what they want next year (career, money, business, health, learning). The app builds a plan that fits the time and money they really have, then coaches them through it one task a day on WhatsApp.

Live: [gogetit.tyo.ai](https://gogetit.tyo.ai) (invite-only)

> This repository is public as a portfolio piece. It is **source-available, not open source**: see [License](#license).

## What it does

- **Intake that adapts:** one question per screen, with voice answers (transcribed) and options that change based on earlier answers. Built to work inside Instagram and WhatsApp in-app browsers.
- **Plan engine:** turns goals into milestones and daily tasks. Pure, unit-tested rules decide capacity, payoff math, scheduling and re-planning. The AI only writes the words.
- **WhatsApp coach:** a daily task, check-ins and weekly re-plans. It sends free-form messages inside WhatsApp's 24-hour customer-service window and approved templates outside it.
- **My 2027 page:** a public, shareable page with Open Graph cards. Backers can cheer a person on. Sensitive answers (debt, income, health) stay private and never appear in share cards.
- **Two editions, one codebase:** US (USD) and Brazil (BRL), with English and Portuguese. The edition comes from the visitor's country and the language from the browser, and the two are chosen independently.
- **Payments and offers:** Stripe checkout for a 12-month plan, with an offer clock (Founding Class deadline or a 7-day free week).
- **Invites and admin:** an invite-only funnel with personal and partner codes. The admin area covers funnel, people, invites, payments and WhatsApp.
- **Phone-first auth:** the phone number is the account. Sign-in is a one-time code over WhatsApp, SMS or email, with optional passkeys.

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, React Server Components, Server Actions, standalone output), React 19, TypeScript |
| UI | Tailwind CSS 4, next-intl (en/pt) |
| Data | MariaDB with Drizzle ORM (mysql2) |
| Background work | DB-backed job queue and scheduler (`FOR UPDATE SKIP LOCKED`), no Redis |
| AI | Claude (Anthropic SDK) for plan writing and coaching copy; OpenAI for speech transcription |
| Messaging | Twilio (WhatsApp, SMS), transactional email |
| Payments | Stripe |
| Bot protection | Cloudflare Turnstile |
| Ops | PM2 and nginx behind Cloudflare, with zero-downtime deploys and automatic rollback |

## Project layout

```
src/
  app/        Routes: marketing, intake, app, public page (p/[slug]), admin, API (webhooks, health, OG images)
  domain/     Pure business rules and math (plan, schedule, pricing, offer clock, journey, wins). Unit-tested.
  server/     Database, auth, messaging, AI, payments, providers, storage
  worker/     Scheduler and job handlers
  components/ UI components
messages/     en / pt translations
drizzle/      SQL migrations
tests/        Vitest suites
deploy/       nginx vhost and Cloudflare real-IP config
scripts/      Deploy script and dev/QA helpers
```

## Running it locally

Requirements: Node 22+ and MariaDB.

```bash
npm install
cp .env.example .env          # fill in DB credentials and secrets; keep MESSAGING_MODE=stub
set -a; . ./.env; set +a
npm run db:migrate
npm run dev                   # web app on http://127.0.0.1:3070
npm run worker                # background jobs, in a second terminal
```

With `MESSAGING_MODE=stub`, WhatsApp, SMS and email go to the `messages_log` table instead of being sent. Numbers listed in `DEV_TEST_PHONES` sign in with the code `424242` (ignored when `APP_ENV=prod`).

Checks:

```bash
npm run typecheck && npm run lint && npm test
```

## Design principles

- **Rules decide; the AI only writes words.** Every number a person sees (hours, money, dates) comes from tested domain code, not from a model.
- **Private by default.** Health, debt and income answers never leave the person's own view.
- **Fast on a phone.** The intake route stays under 90 KB of gzipped JS, with LCP under 1.5 s on 4G.

## License

Copyright © 2026 Tayon, Inc. All rights reserved.

This code is **source-available**: you may read and study it, but you may not use, copy, modify, deploy or redistribute it without written permission. See [LICENSE](LICENSE) for the full terms. The GoGetIt and Tayon names and logos are not licensed.
