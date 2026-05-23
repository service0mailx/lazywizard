# Session Log

## 2026-05-17 (yt-dlp Auth + Cookie Extractor)

- Implemented full yt-dlp authentication system across downloader and spotify APIs
- Created `lib/ytdlp-auth.ts`: detectPlatform, getYtdlpAuthArgs, flushCookieFile, getYtdlpConfig, getYtdlpRateLimitArgs
- Created `app/api/admin/ytdlp-config/route.ts`: GET/POST for admin cookie/credential management
- Created `app/api/admin/ytdlp-test/route.ts`: POST runs yt-dlp dry-run to verify authentication per platform
- Modified `app/api/downloader/route.ts` and `app/api/spotify/download/route.ts` to inject auth+rate-limit args
- Added "Download Sources" section to `app/admin/page.tsx` with platform tabs, cookie textarea, credentials, status badges, Save + Test buttons
- Cookie files written to `/var/www/chat-web/ytdlp/{platform}.txt` (mode 0o600) by admin save action
- Fixed TS2448 (fetchDlConfig used before declaration) by moving to separate useEffect after useCallback
- Created `scripts/cookie_extractor.py`: general-purpose interactive cookie extraction CLI
- Created `scripts/cookie_extractor_android.py`: Bromite-specific extractor for rooted Android via Termux
  - Uses `su -c cp` to copy SQLite DB from org.bromite.chromium to /data/local/tmp/
  - Reads cookies directly (confirmed unencrypted on this device)
  - Outputs Netscape format to ./ytdlp/{platform}.txt
  - Supports --push-to URL --token TOKEN to upload directly to admin API
- Tools page: added Framer Motion whileHover/whileInView, fixed responsive layout, search icon, category selector background, "Register for more tools" badge, footer
- Pricing/privacy/terms/contact pages: added full branded footer

## 2026-05-15 (CSS Revert)

- **User request**: Revert CSS to pre-major-edit state from the May 12 backup.
- **Action**: Extracted `chat-web/app/globals.css` from `chat-web-backup-20260512-224553.tar.gz` and overwrote the current file.
- **What was removed**:
  - `html:not(.dark)` light-mode overrides for hardcoded dark backgrounds (`bg-[#111827]/90` → `bg-surface-container-highest/90`)
  - `html:not(.dark)` border color conversions (`border-white/[0.04]` → dark equivalents)
  - `html:not(.dark)` background conversions (`bg-white/5` → dark equivalents)
  - `html:not(.dark)` hover background conversions
  - `html:not(.dark)` input caret/placeholder color fixes
  - `html:not(.dark)` `text-gray-300/400/500` → `text-on-surface-variant` / `text-outline` mappings
- **File size**: 13,534 bytes → 10,797 bytes (2,737 bytes removed).
- **Commit**: `cb1895a` Revert CSS to pre-refactor state.
- **Deployed**: Pulled on VPS, rebuilt with `npx next build --webpack`, restarted PM2 with `--update-env`. CSS serving correctly (22KB compressed).

## 2026-05-15 (Login "configuration" error + CSS slowness fix)

- **User reports**: (1) Login shows "configuration" error, (2) 3 free users test not working, (3) CSS shows "loading" before site loads — slower than before.
- **Diagnosis 1 — Login "configuration" error**:
  - PM2 env var `DATABASE_URL` was `file:/var/www/chat-web/prisma/prod.db` (old SQLite URL), overriding the `.env` file.
  - Prisma with `provider = "postgresql"` rejected the `file:` protocol → every DB query threw `PrismaClientInitializationError`.
  - NextAuth couldn't initialize its Prisma adapter → generic "configuration" error shown to users on login.
  - **Fix**: `export $(grep -v "^#" .env | xargs) && pm2 restart aivault --update-env` — verified `DATABASE_URL` is now `postgresql://...`.
  - Config API now returns 200. Login should work.
- **Diagnosis 2 — "3 free users test not working"**:
  - Tested chat API with `x-guest-session-id` header: requests 1-3 returned 200, request 4 returned 429.
  - Guest limit (3/day) IS enforced correctly on the API.
  - The symptom was caused by the broken DB connection — users couldn't log in or use any tool because all Prisma queries failed.
  - Now that DB is fixed, both guest (3/day) and free (5/day) tiers work.
- **Diagnosis 3 — CSS "loading" / slowness**:
  - CSS files were 404-ing because `output: "standalone"` + nginx proxying everything to Node.js (no static bypass).
  - Even after adding the nginx static block (2026-05-15 earlier), CSS was uncompressed: 178KB raw, no `Content-Encoding: gzip`.
  - nginx `gzip_types` was commented out — only `text/html` was compressed by default.
  - Google Fonts `Material Symbols` CSS is render-blocking (`rel="stylesheet"`), adding external latency.
  - **Fix 1**: Added `location /_next/static/` to nginx (already done earlier today, but worth noting).
  - **Fix 2**: Added gzip config to nginx server block: `gzip on; gzip_vary on; gzip_proxied any; gzip_comp_level 6; gzip_types text/plain text/css application/json application/javascript ...`
  - CSS compressed: `98e7b98028e65344.css` 178KB → 22KB (87% reduction). JS chunks also compressed.
  - Google Fonts render-blocking remains a potential issue for users on slow/intermittent connections.

## 2026-05-14

- Full project analysis and diagnosis completed.
- User approved full implementation plan with decisions:
  1. PostgreSQL self-hosted (migrate from SQLite)
  2. Add circuit breaker for Starnest API
  3. Per-user server-side activity tracking
  4. Keep light mode, improve it properly
  5. Full plan implementation
- Backup created: `chat-web-backup-20260515-002609.tar.gz`
- Tasks created for all 6 phases.
- Starting Phase 1: Critical Fixes.

## 2026-05-14 (Phase 1 & 2)

- Phase 1 completed:
  - Replaced alert() in billing and admin pages with inline motion error banners.
  - Deleted unused `app/components/Sidebar.tsx`.
  - Added light mode CSS overrides in `app/globals.css` for hardcoded dark backgrounds, white borders, and gray text.
  - Fixed upload/search API error handling to return structured JSON.
  - Removed `ignoreBuildErrors: true` from `next.config.ts`.
  - Fixed TypeScript errors: Stripe API version, Recharts formatter casts, downloader stream chunk typing, resetToken query.
- Phase 2 completed:
  - Added `Activity` model to `prisma/schema.prisma`.
  - Created `app/api/activity/route.ts` with GET/POST handlers.
  - Added `trackActivity` helper to `lib/usage.ts`.
  - Rewrote `app/hooks/useActivityStore.ts` to POST to `/api/activity` and sync server data.
  - Added `syncActivities` calls to `app/dashboard/page.tsx` and `app/history/page.tsx`.
  - Fixed Prisma db push failure on Android by using `sqlite3` CLI directly.
  - Type-check passed.

## 2026-05-14 (Phase 3)

- Fixed hardcoded `bg-[#111827]/90` in transcript, spotify, and image pages → `bg-surface-container-highest/90`.
- Replaced `text-gray-400` and `text-gray-500` with `text-on-surface-variant` / `text-outline-variant` in tool page inputs.
- Replaced `bg-gray-500` status dots with `bg-surface-variant`.
- Added `focus-visible:ring-2 focus-visible:ring-primary/40` to all tool page inputs for accessibility.
- Downloader page already used correct theme tokens; only added focus ring.
- Type-check passed with no errors.

## 2026-05-14 (Phase 4)

- Created `lib/starnest.ts` shared API client:
  - `generateSignature()` with configurable `STARNEST_KID` env var.
  - `getStarnestHeaders()` for common headers.
  - `fetchWithTimeout()` using Node `https.request` with SSL validation (removed `rejectUnauthorized: false`).
  - Per-host circuit breaker: 3 failures opens circuit, 30s cooldown before half-open.
  - `starnestFetch()` with `fallback` and `retryInternal` options.
- Migrated all Starnest routes to shared client:
  - `app/api/chat/route.ts` — fallback + retry on INTERNAL_EXCEPTION.
  - `app/api/image/route.ts` — fallback enabled.
  - `app/api/search/route.ts` — simplified with `starnestFetch(..., fallback: true)`.
  - `app/api/upload/route.ts` — manual retry then fallback.
  - `app/api/transcript/route.ts` — fallback enabled.
- Deleted `app/api/_utils.ts` (removed insecure `fetchNoVerify`).
- Rotated `NEXTAUTH_SECRET` to secure random base64 value in `.env`.
- Added `STARNEST_KID` env var to `.env`.
- Created `lib/logger.ts` with structured JSON logging (timestamp, level, service, meta).
- Replaced `console.error` with `logger.error` in search, upload, transcript, and activity API routes.
- Type-check passed with no errors.

## 2026-05-14 (Phase 5)

- Created `lib/routes.ts` with centralized `ROUTES`, `TOOL_ROUTES`, and `ACTIVITY_ROUTE_MAP`.
- Created `lib/plans.ts` with `PLAN_LIMITS`, `BILLING_PLANS`, `PRICING_PLANS`, and helper functions.
- Updated `lib/usage.ts` to import `PLAN_LIMITS` from `lib/plans` instead of duplicating.
- Updated `app/billing/page.tsx` and `app/pricing/page.tsx` to use shared plan configs.
- Updated `app/history/page.tsx` to use `ACTIVITY_ROUTE_MAP` and `ROUTES` from `lib/routes`.
- Created `app/components/PageHeader.tsx` with 8 predefined color variants and gradient icon styling.
- Created `app/components/ErrorBanner.tsx` with conditional rendering (returns null if no message).
- Refactored transcript, spotify, image, and downloader pages to use `PageHeader` and `ErrorBanner`.
- Type-check passed with no errors.

## 2026-05-14 (Phase 6)

- Updated `prisma/schema.prisma` datasource provider from `sqlite` to `postgresql`.
- Installed `pg` (PostgreSQL driver) and `better-sqlite3` (for data migration).
- Updated `.env` with placeholder PostgreSQL connection string; kept SQLite URL commented.
- Created `scripts/migrate-to-postgres.sh` to install/configure PostgreSQL on the VPS.
- Created `scripts/migrate-data.ts` to transfer existing SQLite data to PostgreSQL.
- Created `types/better-sqlite3.d.ts` for TypeScript support.
- Regenerated Prisma Client for PostgreSQL successfully.
- Type-check passed with no errors.

## 2026-05-15 (CSS Not Loading — Post-Deploy Fix)

- **Diagnosis**: `output: "standalone"` in `next.config.ts` caused Next.js to build a minimal server at `.next/standalone/server.js`. Static assets (CSS, JS, media) remained in `.next/static/` and were not copied into the standalone directory. PM2 ran the standalone server, which returned 404 for all `/_next/static/*` requests. nginx proxied everything to port 3000 with no static file bypass.
- **Fix applied on VPS**:
  1. Added nginx `location /_next/static/` block to serve files directly from `/var/www/chat-web/.next/static/` with 1-year cache headers.
  2. Fixed directory permission `drwx------` on `/var/www/chat-web` (owner was uid 10353) — added `o+x` so nginx worker (`www-data`) could traverse into the directory.
- **Verification**: CSS (`200`), JS chunks (`200`), media files (`200`), homepage (`200`).
- **No code changes needed** — purely a VPS nginx/permissions fix.

## 2026-05-14 (Deployment)

- Committed all 6 phases: `4b17ca7` refactor: 6-phase overhaul
- Pushed to remote: `origin/main` updated
- **VPS deployment**:
  - Installed PostgreSQL 14 on VPS (38.91.104.191)
  - Created `aivault` database and user
  - Configured `pg_hba.conf` for md5 local auth
  - Updated VPS `.env` with PostgreSQL connection string
  - Pulled latest code from origin/main
  - Installed new npm dependencies (`pg`, `better-sqlite3`)
  - Ran `npx prisma db push --accept-data-loss` — schema synced successfully
  - Ran `npx tsx scripts/migrate-data.ts` — migrated 5 users, 3 site configs, 118 usage logs
  - Built with `npx next build --webpack`
  - Restarted PM2 process `aivault` with `--update-env`
  - Health check passed: `/pricing` returns HTTP 200
- **Note**: SQLite DB `prisma/prod.db` remains on VPS as backup but is no longer used by the app.

## 2026-05-12

- Read backup `app/admin/page.tsx.bak-2026-05-12` and existing components `StatsCard.tsx`, `UserChart.tsx`.
- Replaced `app/admin/page.tsx` with comprehensive dashboard.
- Preserved all existing user management logic: search, plan dropdown, expiry date input, custom limit input, status badges, suspend/activate, password reset inline form, delete.
- Added stats row with 4 `StatsCard` components fetching `/api/admin/stats`.
- Added `UserChart` section for signups and plan distribution.
- Added bulk actions: select-all checkbox, per-row checkboxes, bulk suspend and bulk delete buttons.
- Added Site Config section with logo style selector and site name input, moved from /user page.
- Updated table `colSpan` from 8 to 9 for checkbox column.
- Committed: `f3d19d3` feat(admin): rewrite admin dashboard with stats and charts.

## 2026-05-12 (Task 1: Add Prisma Models for StripeCustomer and Invoice)

- Appended `StripeCustomer` and `Invoice` models to `prisma/schema.prisma`.
- Fixed pre-existing schema drift (`User` field order and `SiteConfig` unique index map) that blocked `npx prisma db push` on VPS.
- Pushed schema to VPS database successfully: `Your database is now in sync with your Prisma schema.`
- Generated Prisma Client on VPS.
- Committed: `83122f9` feat(stripe): add StripeCustomer and Invoice models.

## 2026-05-12 (Task 3: Create Stripe Checkout API)

- Created `app/api/stripe/checkout/route.ts` with POST handler.
- Validates session via `auth()`, returns 401 if missing.
- Validates `plan` body param (`pro` | `lifetime`), returns 400 if invalid.
- Selects correct Stripe price ID from env vars (`STRIPE_PRICE_PRO` / `STRIPE_PRICE_LIFETIME`).
- Finds or creates Stripe customer (Prisma `stripeCustomer` record + Stripe API `customers.create`).
- Creates Stripe Checkout session:
  - `mode: "subscription"` for pro, `"payment"` for lifetime.
  - `success_url` / `cancel_url` pointing to `/billing`.
  - Metadata includes `userId` and `plan`.
- Returns `{ url: checkoutSession.url }` on success.
- Committed: `4f276f7` feat(stripe): add checkout session API.

## 2026-05-12 (Task 4: Create Stripe Webhook Handler)

- Created `app/api/stripe/webhook/route.ts` with POST handler.
- Reads `STRIPE_WEBHOOK_SECRET` from env for signature verification.
- Uses `stripe.webhooks.constructEvent` to verify and parse Stripe events.
- Handles `checkout.session.completed`:
  - Extracts `userId` and `plan` from session metadata.
  - Updates `prisma.user` plan field.
  - Updates `prisma.stripeCustomer` record with subscription ID and active status.
  - Creates `prisma.invoice` record with amount, currency, status, plan, and Stripe invoice ID.
- Returns `{ received: true }` for all verified events.
- Returns 400 for invalid signatures, 500 for unhandled errors.
- Committed: `ade7106` feat(stripe): add webhook handler for checkout completion.

## 2026-05-12 (Task 5: Create Stripe Customer Portal API)

- Created `app/api/stripe/portal/route.ts` with POST handler.
- Validates session via `auth()`, returns 401 if missing.
- Looks up `stripeCustomer` by `userId` from Prisma, returns 404 if not found.
- Creates Stripe Billing Portal session via `stripe.billingPortal.sessions.create`.
- `return_url` points to `/billing` using `NEXTAUTH_URL` env var.
- Returns `{ url: portalSession.url }` on success.
- Committed: `e77754d` feat(stripe): add customer portal API.

## 2026-05-12 (Task 6: Create Invoices List API)

- Created `app/api/invoices/route.ts` with GET handler.
- Validates session via `auth()`, returns 401 if missing.
- Fetches `prisma.invoice.findMany` filtered by `userId`, ordered by `createdAt: "desc"`.
- Returns 500 with console error on unexpected failures.
- Committed: `777653f` feat(stripe): add invoices list API.

## 2026-05-12 (Task 7: Create Billing Page Components)

- Created `app/components/billing/UsageRing.tsx` with animated SVG ring, color thresholds, and center label.
- Created `app/components/billing/PlanCard.tsx` with highlight badge, current plan indicator, feature list, and upgrade button.
- Created `app/components/billing/PaymentHistory.tsx` with loading spinner, empty state, and animated invoice list fetching `/api/invoices`.
- Committed: `feat(billing): add UsageRing, PlanCard, and PaymentHistory components`.

## 2026-05-12 (Task 8: Rewrite Billing Page)

- Replaced `app/billing/page.tsx` with full implementation from plan.
- Uses `Layout` component with `title="Billing"`.
- Shows success/cancel banners from query params (`?success=true`, `?canceled=true`).
- Left column (`lg:col-span-8`):
  - Usage stats with `UsageRing` + by-tool breakdown + used/limit/remaining grid.
  - Plan comparison grid with `PlanCard` components (free/pro/lifetime).
- Right column (`lg:col-span-4`):
  - Current plan card with "Manage Subscription" button (calls `/api/stripe/portal`).
  - Payment history with `PaymentHistory` component.
- `handleUpgrade` calls `/api/stripe/checkout` then redirects to Stripe.
- `handleManageSubscription` calls `/api/stripe/portal` then redirects to Stripe portal.
- Committed: `bdfb1b8` feat(billing): rewrite billing page with Stripe integration.

## 2026-05-12 (Task 9: Create Admin Dashboard Components)

- Created `app/components/admin/StatsCard.tsx` with glass-panel styling, motion animation, and color variants.
- Created `app/components/admin/UserChart.tsx` with signup bar chart and plan distribution, fetching `/api/admin/stats`.

## 2026-05-12 (Task 10: Create Admin Stats API)

- Created `app/api/admin/stats/route.ts` with GET handler.
- Validates session via `auth()`, returns 403 if `!session.user.isAdmin`.
- Aggregates:
  - `totalUsers` via `prisma.user.count()`.
  - `activeToday` via `prisma.usageLog.groupBy` on today's date.
  - `revenue` via `prisma.invoice.findMany` for paid invoices this month, summed.
  - `plans` distribution via `prisma.user.groupBy` by plan.
  - `signups` over last 30 days via `prisma.user.findMany` and bucketed by day.
- Returns JSON with all stats on success, 500 on error.
- Committed: `5905559` feat(admin): add dashboard stats API.

## 2026-05-12 (Task 11: Rewrite Admin Dashboard Page)

- Read backup `app/admin/page.tsx.bak-2026-05-12` and existing components `StatsCard.tsx`, `UserChart.tsx`.
- Replaced `app/admin/page.tsx` with comprehensive dashboard.
- Preserved all existing user management logic: search, plan dropdown, expiry date input, custom limit input, status badges, suspend/activate, password reset inline form, delete.
- Added stats row with 4 `StatsCard` components fetching `/api/admin/stats`.
- Added `UserChart` section for signups and plan distribution.
- Added bulk actions: select-all checkbox, per-row checkboxes, bulk suspend and bulk delete buttons.
- Added Site Config section with logo style selector and site name input, moved from /user page.
- Updated table `colSpan` from 8 to 9 for checkbox column.
- Committed: `f3d19d3` feat(admin): rewrite admin dashboard with stats and charts.
