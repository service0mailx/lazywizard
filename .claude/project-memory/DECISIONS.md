# Decisions Log

## 2026-05-11: Add planExpiresAt and customLimit to User model

- Added `planExpiresAt` (DateTime?) and `customLimit` (Int?) to `User` model in `prisma/schema.prisma`.
- Prisma `migrate dev` fails on Android/Termux due to schema engine JSON parse bug.
- Applied migration manually via `sqlite3` direct SQL execution, then ran `npx prisma generate` successfully.
- Committed schema, migration SQL, and updated `prisma/prod.db`.

## 2026-05-12: Rewrite admin dashboard page (Task 11)

- Preserved all existing user management logic from backup: search, plan editing, expiry date, custom limit, suspend/activate, password reset inline, delete.
- Added StatsCard row with 4 cards (Total Users, Active Today, Revenue MTD, Support Tickets).
- Added UserChart component for signups and plan distribution.
- Added bulk actions: select-all checkbox per row, bulk suspend and bulk delete buttons.
- Moved Site Config (logo style + site name) from /user page into admin dashboard.
- Table colSpan updated from 8 to 9 to accommodate checkbox column.
