# Decisions Log

## 2026-05-11: Add planExpiresAt and customLimit to User model

- Added `planExpiresAt` (DateTime?) and `customLimit` (Int?) to `User` model in `prisma/schema.prisma`.
- Prisma `migrate dev` fails on Android/Termux due to schema engine JSON parse bug.
- Applied migration manually via `sqlite3` direct SQL execution, then ran `npx prisma generate` successfully.
- Committed schema, migration SQL, and updated `prisma/prod.db`.
