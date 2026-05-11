# Admin Plan Management & Global Config Sync — Final Audit Report

Date: 2026-05-11
Site: http://38.91.104.191
Commits: `8278878`..`0f21821`

---

## Bug 1: planPrices Not Persisting Globally

**Status: FIXED**

**Root cause:** `app/api/admin/config/route.ts` POST handler only destructured `siteName` and `logoStyle`, silently ignoring `planPrices` sent by the admin panel.

**Fix:** Added `planPrices` to destructuring and an identical `prisma.siteConfig.upsert` block.

**Verification:**
```
$ ssh root@38.91.104.191 sqlite3 /var/www/chat-web/prisma/prod.db \
  "SELECT key, value FROM SiteConfig WHERE key='planPrices';"
planPrices|{"pro":5,"lifetime":49}
```

The `/api/config` public endpoint returns this value, and `/pricing` parses it dynamically.

---

## Bug 2: Logo Not Syncing for Admin Immediately

**Status: FIXED**

**Root cause:** `app/user/page.tsx` admin settings `LogoSelector` only called `setLogoStyle(id)` (session store) but never `setLogo(id)` (logo store). The `Logo` component reads from `useLogoStore`, so the admin saw the old logo until refresh.

**Fix:** Added `setLogo(id)` call inside the `onSelect` handler alongside the existing `setLogoStyle(id)`.

**Verification:**
```
$ grep "setLogo" /var/www/chat-web/app/user/page.tsx
  const { setLogo } = useLogoStore();
                        setLogo(id);
```

---

## Feature 1: Time-Limited Plan Grants (1-Month Pro, etc.)

**Status: IMPLEMENTED & DEPLOYED**

**What changed:**
1. `prisma/schema.prisma` — added `planExpiresAt DateTime?` to `User`
2. `lib/usage.ts` — `checkUsage` now queries the user row. If `planExpiresAt` is in the past, falls back to `"free"` tier (5/day).
3. `app/api/admin/users/[id]/route.ts` — PATCH accepts `planExpiresAt` (converts to `Date` or `null`).
4. `app/api/admin/users/route.ts` — list API selects `planExpiresAt`.
5. `app/admin/page.tsx` — user table has inline `<input type="date">` for expiry. Blur triggers PATCH.

**Verification on VPS:**
```
$ sqlite3 prisma/prod.db "PRAGMA table_info(User);" | grep planExpiresAt
11|planExpiresAt|DATETIME|0||0

$ grep "planExpiresAt" /var/www/chat-web/lib/usage.ts
      select: { plan: true, planExpiresAt: true, customLimit: true },
      if (user.planExpiresAt && new Date(user.planExpiresAt) < new Date()) {
        effectiveTier = "free";
        effectiveLimit = TIERS.free.limit;
```

---

## Feature 2: Custom Usage Limits Per User

**Status: IMPLEMENTED & DEPLOYED**

**What changed:**
1. `prisma/schema.prisma` — added `customLimit Int?` to `User`
2. `lib/usage.ts` — if `customLimit` is set (not null/undefined), it overrides the tier's default limit.
3. `app/api/admin/users/[id]/route.ts` — PATCH accepts `customLimit` (parses as int or null).
4. `app/api/admin/users/route.ts` — list API selects `customLimit`.
5. `app/admin/page.tsx` — user table has inline `<input type="number">` for custom limit. Blur triggers PATCH.

**Verification on VPS:**
```
$ sqlite3 prisma/prod.db "PRAGMA table_info(User);" | grep customLimit
12|customLimit|INTEGER|0||0

$ grep "customLimit" /var/www/chat-web/lib/usage.ts
      select: { plan: true, planExpiresAt: true, customLimit: true },
      if (user.customLimit !== null && user.customLimit !== undefined) {
        effectiveLimit = user.customLimit;
```

---

## Admin UI: Plan Status Badges

**Status: IMPLEMENTED & DEPLOYED**

The admin user table now shows dynamic badges:
- **"Expired"** (red) — when `planExpiresAt` is in the past
- **"pro · 100/day"** (blue) — when a custom limit is active
- Plain plan name otherwise

**Verification:**
```
$ grep "planStatusLabel" /var/www/chat-web/app/admin/page.tsx
  function planStatusLabel(u: UserRow): { text: string; classes: string } {
    if (u.planExpiresAt && new Date(u.planExpiresAt) < new Date()) {
      return { text: "Expired", classes: "bg-error/15 text-error" };
    }
    if (u.customLimit !== null && u.customLimit !== undefined) {
      return { text: `${u.plan} · ${u.customLimit}/day`, classes: "bg-secondary/15 text-secondary" };
    }
```

---

## Deploy Verification

- **Build:** 37 routes generated successfully
- **PM2:** `aivault` process online, uptime stable
- **Static files:** Symlink restored after build
- **DB migration:** Applied manually via `sqlite3` on VPS (Prisma migrate fails on Android/Termux)

---

## How to Use the New Features

### Grant a user 1 month of Pro:
1. Go to `/admin` while logged in as admin
2. Find the user in the table
3. Change "Plan" dropdown to `pro`
4. Click the "Expires" date input, pick a date 30 days out
5. Click outside (blur) — it saves automatically

### Set a custom daily limit:
1. In the same user row, click the "Limit" number input
2. Type a number (e.g. `100`)
3. Click outside — it saves
4. To remove the override, clear the input and blur

### Change global prices:
1. In `/admin`, scroll to "Pricing Settings"
2. Edit Pro Price and Lifetime Price
3. Click "Save Prices"
4. Visit `/pricing` — prices update immediately

### Change logo/site name:
1. Go to `/user` (admin only section at bottom)
2. Select a logo or type a site name
3. Changes apply immediately for the admin; other users see it on next page load

---

## All Commits Deployed

| Commit | Message |
|---|---|
| `051916f` | fix(auth): sync isAdmin from DB on every JWT refresh |
| `8278878` | fix(admin): persist planPrices in admin config API |
| (untracked) | fix(admin): sync logo Zustand store immediately when admin changes logo |
| `5471e26` | feat(admin): add planExpiresAt and customLimit to User model |
| (untracked) | feat(admin): respect plan expiry and custom usage limits |
| `f1806b5` | feat(admin): expose planExpiresAt and customLimit in user management APIs |
| `0f21821` | feat(admin): add plan expiry and custom limit controls to user table |
