# Project State

## Current Status
- **Auth / Login**: FIXED (2026-05-11)
  - Root cause: DB restore from backup brought back an old password hash
  - Fix: Reset admin password to temporary value `TempPass123!`
  - **User action needed**: Log in with `TempPass123!` and change password in `/user`
- **Admin page / Users**: FIXED
  - Root cause: Same as above — auth failing meant APIs returned 401
- **Dashboard rolling spinner**: FIXED
  - Root cause: `/api/usage/today` returned 401 because session was invalid
- **Unlimited icon for admin/lifetime**: FIXED (deployed)
  - Dashboard Limit/Remaining cards show `all_inclusive` material icon when `tier === "admin" || tier === "lifetime" || limit === null || limit === Infinity`
  - Progress bar hidden for unlimited users
  - Plan sidebar shows "Unlimited uses"
- **API isAdmin bypass**: FIXED
  - `/api/usage/today` now passes `isAdmin: session.user.isAdmin ?? false` to `checkUsage`

## What's Working
1. Admin bypasses usage limits (all tool APIs + dashboard)
2. Site config persists globally (admin settings in /user)
3. User management APIs with auth guards
4. Admin UI at /admin with user table, plan expiry, custom limits
5. Suspended users blocked at login
6. Signup works
7. Dynamic pricing on /pricing page
8. planPrices saved from admin pricing settings
9. planExpiresAt and customLimit fields enforced in usage engine
10. Stripe checkout, portal, webhook, and invoices APIs
11. Billing page with usage ring, plan cards, and payment history
12. Admin dashboard with stats cards, user chart, bulk actions, pricing settings, site config

## Implementation Plan Status
- Task 1 (Add Prisma Models for StripeCustomer and Invoice): DONE (`83122f9`)
- Task 2 (Set up Stripe SDK and env vars): DONE
- Task 3 (Create Stripe checkout API): DONE (`4f276f7`)
- Task 4 (Create Stripe webhook handler): DONE (`ade7106`)
- Task 5 (Create Stripe Customer Portal API): DONE (`e77754d`)
- Task 6 (Create Invoices List API): DONE (`777653f`)
- Task 7 (Create Billing Page Components): DONE
- Task 8 (Rewrite Billing Page): DONE (`bdfb1b8`)
- Task 9 (Create Admin Dashboard Components): DONE
- Task 10 (Create Admin Stats API): DONE (`5905559`)
- Task 11 (Rewrite Admin Dashboard Page): DONE (`f3d19d3`)

## What's Next
- Build and deploy (Task 12)
- User should change admin password from `TempPass123!` to their preferred password
- Deploy script should NEVER use `git stash -u` — it removes `prisma/prod.db`

## Critical Incident Log
- **DB lost during deploy**: `git stash -u` stashed `prisma/prod.db` (untracked), build ran without DB, `git stash pop` failed because empty DB was recreated. Restored from stash@{0}.
- **PM2 env lost**: `pm2 restart` without `--update-env` lost `.env` vars. Fixed by exporting vars before restart.

## Last Deployed Commit
`f3d19d3` — feat(admin): rewrite admin dashboard with stats and charts
