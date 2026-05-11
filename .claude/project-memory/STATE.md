# Project State

## Current Status
- **planPrices persistence**: FIXED (2026-05-11)
- **Root cause**: The `/api/admin/config` POST handler only destructured `siteName` and `logoStyle`, ignoring `planPrices` sent by the admin panel.
- **Fix**: Added `planPrices` to destructuring and an `upsert` block identical to existing ones, persisting it to the `SiteConfig` table.

## What's Working
1. Admin bypasses usage limits
2. Site config persists globally (admin settings in /user)
3. User management APIs with auth guards
4. Admin UI at /admin
5. Suspended users blocked at login
6. Signup works
7. Dynamic pricing on /pricing page
8. **planPrices now saved from admin pricing settings**
9. **Admin UI shows plan expiry and custom limit controls in user table**
10. **All commits deployed to VPS as of 2026-05-11**

## What's Next
- None — all changes deployed and verified

## Task 3 Complete
- `planExpiresAt` and `customLimit` fields added to `User` model.
- Prisma client generated successfully.
- Migration applied manually via `sqlite3` (Android/Termux workaround).
- Committed as `5471e26`.

## Last Deployed Commit
`0f21821` — feat(admin): add plan expiry and custom limit controls to user table
