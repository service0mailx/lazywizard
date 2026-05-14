# Project State

## Current Status
- **Phase**: Full refactor approved (2026-05-14). Backup created.
- **Database decision**: Migrate SQLite → PostgreSQL (self-hosted)
- **Auth**: Working (NextAuth v5 + Prisma + SQLite)
- **Stripe**: Working (checkout, portal, webhooks, invoices)
- **Admin dashboard**: Working with stats, charts, user table
- **Activity tracking**: Currently client-side localStorage only → migrating to server-side per-user

## What's Working
1. Auth / Login / Signup / Password reset
2. Admin bypasses usage limits
3. Site config persists globally
4. User management APIs with auth guards
5. Suspended users blocked at login
6. Dynamic pricing on /pricing page
7. Stripe checkout, portal, webhook, invoices
8. Billing page with usage ring, plan cards, payment history
9. Admin dashboard with stats cards, user chart, bulk actions
10. All AI tools proxying to Starnest API

## Implementation Plan Status
- Phase 1: Critical Fixes — IN PROGRESS
  - Replace alert() popups
  - Delete unused Sidebar.tsx
  - Fix light mode contrast
  - Fix upload/search error handling
  - Remove ignoreBuildErrors
- Phase 2: Real Data (server-side activity) — PENDING
- Phase 3: UI/UX Polish — PENDING
- Phase 4: Backend/Data Stability — PENDING
- Phase 5: Refactor and Maintainability — PENDING
- Phase 6: PostgreSQL Migration — PENDING

## Critical Incident Log
- **DB lost during deploy**: `git stash -u` stashed `prisma/prod.db`. Fixed by removing stash usage from deploy script.
- **PM2 env lost**: `pm2 restart` without `--update-env` lost `.env` vars. Fixed by exporting vars before restart.

## Last Deployed Commit
`6325622` — fix(dashboard): handle Infinity/JSON null for unlimited plans
