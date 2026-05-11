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

