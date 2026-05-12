# Session Log

## 2026-05-11

- Added `planExpiresAt` and `customLimit` fields to `User` model in `prisma/schema.prisma`.
- Manually applied migration SQL to SQLite database (`prisma/prod.db`) because `npx prisma migrate dev` fails on Android with schema engine JSON parse error.
- Ran `npx prisma generate` successfully.
- Committed changes with message: `feat(admin): add planExpiresAt and customLimit to User model`.

## 2026-05-11 (Task 5)

- Read `app/api/admin/users/route.ts` and `app/api/admin/users/[id]/route.ts`.
- Added `planExpiresAt: true` and `customLimit: true` to the GET select in `app/api/admin/users/route.ts`.
- Updated PATCH handler in `app/api/admin/users/[id]/route.ts` to destructure `planExpiresAt` and `customLimit`.
- Updated `prisma.user.update` data object to conditionally persist `planExpiresAt` (as Date or null) and `customLimit` (as parsed int or null).
- Self-reviewed changes via `git diff`.
- Committed with message: `feat(admin): expose planExpiresAt and customLimit in user management APIs`.

## 2026-05-11 (Task 6)

- Read `app/admin/page.tsx` and confirmed current structure.
- Updated `UserRow` interface to include `planExpiresAt` and `customLimit`.
- Added `expiryEdits` and `limitEdits` state hooks for inline editing.
- Added `planStatusLabel` helper function to compute badge text/classes.
- Added `Expires` and `Limit` table headers.
- Added inline date input for `planExpiresAt` and number input for `customLimit` in each user row with PATCH on blur.
- Replaced "Active" status badge with dynamic plan status badge (Expired, custom limit, or plan name).
- Updated empty state `colSpan` from 6 to 8.
- Self-reviewed changes via `git diff`.
- Committed with message: `feat(admin): add plan expiry and custom limit controls to user table`.

## 2026-05-11 (Task 7: Build and Deploy)

- Verified all 7 commits are present locally (`0f21821` through `051916f`).
- Local build: `npx next build --webpack` succeeded with 37 routes (17 static + 20 dynamic).
- Pushed `main` to GitHub (`051916f..0f21821`).
- Deployed to VPS (`root@38.91.104.191`):
  - Backed up `prisma/prod.db`.
  - Pulled latest `main` (fast-forward from `051916f` to `0f21821`).
  - Applied DB migration: `ALTER TABLE User ADD COLUMN planExpiresAt DATETIME;` and `customLimit INTEGER;`.
  - `npm install` and `npm run build` succeeded with 37 routes.
  - Restored static symlink and restarted PM2 (`aivault`).
- Audit:
  - `GET /api/config` returns `{}` as expected (no config set yet).
  - `GET /api/admin/users?q=` returns `{"error":"Forbidden"}` with 403, confirming auth guard is active.
  - Verified `app/api/admin/users/route.ts` includes `planExpiresAt` and `customLimit` in the Prisma select.
  - Verified VPS DB schema includes both new columns via `PRAGMA table_info(User)`.

## 2026-05-11 (Incident Response)

- User reported: admin page empty, dashboard rolling, unlimited icon missing.
- **Diagnosis**: DB restore changed admin password hash. Login failing → session null → APIs returning 401.
- **Fix 1**: Reset admin password to `TempPass123!` via Prisma script on VPS.
- **Fix 2**: `/api/usage/today` was not passing `isAdmin` to `checkUsage` → admin saw free tier limits. Fixed in `app/api/usage/today/route.ts`.
- **Fix 3**: Dashboard now shows `all_inclusive` icon for admin/lifetime plans. Handles JSON `null` from `Infinity` serialization.
- **Critical incident during deploy**: `git stash -u` in deploy script stashed `prisma/prod.db` (untracked), build ran without DB, `git stash pop` failed because empty DB was recreated. Lost production data temporarily.
  - **Recovery**: Removed empty `prisma/prod.db`, ran `git stash pop stash@{0}` to restore real DB.
  - **Lesson**: Never use `git stash -u` in deploy scripts on this repo.
- **PM2 env issue**: `pm2 restart` without `--update-env` lost `.env` vars (AUTH_SECRET missing → `error=Configuration`).
  - **Fix**: Export `.env` vars in shell before `pm2 restart aivault --update-env`.
- Committed and deployed all fixes. Final commit `6325622` on VPS.
- Tested login, session, usage API, admin users API — all green.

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
