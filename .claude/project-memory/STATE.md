# Project State

## Current Status
- **Phase**: Full refactor approved (2026-05-14). Backup created.
- **Database decision**: Migrate SQLite → PostgreSQL (self-hosted)
- **Auth**: Working (NextAuth v5 + Prisma + PostgreSQL)
- **Stripe**: Working (checkout, portal, webhooks, invoices)
- **Admin dashboard**: Working with stats, charts, user table
- **Activity tracking**: Server-side with Prisma Activity model + Zustand localStorage cache. Frontend POSTs to /api/activity, syncs on mount.
- **Database**: Migrated from SQLite to PostgreSQL (self-hosted on VPS)

## What's Working
1. Auth / Login / Signup / Password reset (fixed 2026-05-15: PM2 env var)
2. Admin bypasses usage limits
3. Site config persists globally
4. User management APIs with auth guards
5. Suspended users blocked at login
6. Dynamic pricing on /pricing page
7. Stripe checkout, portal, webhook, invoices
8. Billing page with usage ring, plan cards, payment history
9. Admin dashboard with stats cards, user chart, bulk actions
10. All AI tools proxying to Starnest API
11. Server-side activity tracking (GET/POST /api/activity)
12. ~~Light mode CSS overrides for hardcoded dark backgrounds~~ — REVERTED on 2026-05-15 (restored from May 12 backup)
13. Static assets (CSS, JS, media) served correctly via nginx with long-term cache
14. Gzip compression enabled for CSS/JS/JSON (178KB → 22KB)
15. Guest usage limit (3/day) enforced correctly
16. Free tier usage limit (5/day) enforced correctly

## Implementation Plan Status
- Phase 1: Critical Fixes — COMPLETED
  - Replaced alert() popups with inline error banners
  - Deleted unused Sidebar.tsx
  - Fixed light mode contrast in globals.css
  - Fixed upload/search error handling
  - Removed ignoreBuildErrors from next.config.ts
- Phase 2: Real Data (server-side activity) — COMPLETED
  - Added Activity model to Prisma schema
  - Created /api/activity route (GET/POST)
  - Rewrote useActivityStore to sync with server
  - Added syncActivities calls to dashboard and history pages
- Phase 3: UI/UX Polish — COMPLETED
  - Fixed hardcoded `bg-[#111827]/90` in transcript, spotify, image pages
  - Replaced `text-gray-400/500` with theme tokens in tool pages
  - Added `focus-visible:ring-2` to tool inputs for accessibility
  - Downloader page already used correct tokens
- Phase 4: Backend/Data Stability — COMPLETED
  - Created `lib/starnest.ts` shared client with signature gen, headers, timeout, SSL validation, circuit breaker
  - Migrated chat, image, search, upload, transcript routes to `starnestFetch`
  - Deleted `app/api/_utils.ts` (removed insecure `rejectUnauthorized: false`)
  - Rotated `NEXTAUTH_SECRET` to secure random value
  - Added `STARNEST_KID` env var support
  - Created `lib/logger.ts` with structured JSON logging
  - Replaced `console.error` with `logger.error` in API routes
- Phase 5: Refactor and Maintainability — COMPLETED
  - Created `lib/routes.ts` with centralized route constants and activity route map
  - Created `lib/plans.ts` with `PLAN_LIMITS`, `BILLING_PLANS`, `PRICING_PLANS`, and helpers
  - Updated `lib/usage.ts` to import `PLAN_LIMITS` from `lib/plans`
  - Updated billing and pricing pages to use shared plan configs
  - Updated history page to use `ACTIVITY_ROUTE_MAP` from `lib/routes`
  - Created `app/components/PageHeader.tsx` reusable component with 8 color variants
  - Created `app/components/ErrorBanner.tsx` reusable component
  - Refactored transcript, spotify, image, and downloader pages to use `PageHeader` and `ErrorBanner`
- Phase 6: PostgreSQL Migration — COMPLETED AND DEPLOYED
  - Updated `prisma/schema.prisma` datasource provider from `sqlite` to `postgresql`
  - Installed `pg` driver for Node.js
  - Installed `better-sqlite3` for data migration script
  - Updated `.env` with PostgreSQL connection string
  - Created `scripts/migrate-to-postgres.sh` to install and configure PostgreSQL on VPS
  - Created `scripts/migrate-data.ts` to transfer data from SQLite to PostgreSQL
  - **Deployed**: PostgreSQL installed on VPS, schema pushed, all data migrated (5 users, 3 site configs, 118 usage logs), app built and restarted

## Critical Incident Log
- **DB lost during deploy**: `git stash -u` stashed `prisma/prod.db`. Fixed by removing stash usage from deploy script.
- **PM2 env lost**: `pm2 restart` without `--update-env` lost `.env` vars. Fixed by exporting vars before restart.
- **PostgreSQL migration**: Migrated 5 users, 3 site configs, 118 usage logs from SQLite to PostgreSQL on 2026-05-14. No data loss.
- **CSS 404 after deploy**: `output: "standalone"` in `next.config.ts` caused standalone server to not serve static files. nginx proxied everything to Node.js. Fixed by adding nginx `location /_next/static/` block with filesystem alias + fixing `drwx------` permissions on `/var/www/chat-web` so nginx worker (`www-data`) could traverse.
- **Login "configuration" error (2026-05-15)**: PM2 environment still had `DATABASE_URL=file:/var/www/chat-web/prisma/prod.db` (SQLite), overriding `.env`. Prisma rejected it, NextAuth threw "configuration" error. Fixed with `pm2 restart aivault --update-env` after exporting correct `.env` vars.
- **CSS uncompressed / slow (2026-05-15)**: nginx `gzip_types` was commented out — only HTML was compressed. 178KB CSS served raw. Fixed by adding `gzip on; gzip_vary on; gzip_proxied any; gzip_comp_level 6; gzip_types ...` to nginx server block. CSS now 22KB (87% reduction).

## yt-dlp Auth System (2026-05-17) — CODED, NOT YET DEPLOYED
- `lib/ytdlp-auth.ts` — platform detection, cookie file management, auth arg injection
- `app/api/admin/ytdlp-config/route.ts` — GET/POST for admin cookie/credential management
- `app/api/admin/ytdlp-test/route.ts` — per-platform yt-dlp dry-run test
- `app/api/downloader/route.ts` — auth args injected
- `app/api/spotify/download/route.ts` — auth args injected for YT downloads
- `app/admin/page.tsx` — "Download Sources" section with platform tabs, cookies, credentials, test
- `scripts/cookie_extractor_android.py` — Bromite cookie extractor for rooted Android/Termux
- Cookie files location on VPS: `/var/www/chat-web/ytdlp/{platform}.txt` (chmod 700 dir)
- **Next**: Deploy with `scripts/deploy.sh` after logging into platforms in Bromite and running cookie extractor

## Last Deployed Commit
`cb1895a` — Revert CSS to pre-refactor state (restored from May 12 backup)
