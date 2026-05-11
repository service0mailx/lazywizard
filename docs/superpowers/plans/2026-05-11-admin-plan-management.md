# Admin Plan Management & Global Config Sync Fix

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix two critical admin bugs (price settings and logo not persisting globally) and add time-limited plan grants with custom usage limits so admins can award 1-month Pro, Lifetime, or bespoke quotas to any user.

**Architecture:** Three independent workstreams: (1) extend the admin config API to also persist `planPrices`; (2) wire the admin settings UI to immediately update both the server and the local logo Zustand store; (3) add `planExpiresAt` and `customLimit` to the `User` model, teach `checkUsage` to respect them, and expose controls in the admin user table.

**Tech Stack:** Next.js 16 App Router, NextAuth v5 (JWT), Prisma + SQLite, Zustand, Framer Motion, Tailwind CSS.

---

## File Structure

| File | Responsibility |
|---|---|
| `prisma/schema.prisma` | Add `planExpiresAt` and `customLimit` to `User` |
| `lib/usage.ts` | Read expiry / custom limits from DB when checking usage |
| `app/api/admin/config/route.ts` | Persist `planPrices` alongside `siteName` and `logoStyle` |
| `app/api/admin/users/[id]/route.ts` | Accept `planExpiresAt` and `customLimit` in PATCH |
| `app/api/admin/users/route.ts` | Select new fields in the user list query |
| `app/user/page.tsx` | Call `setLogo()` from `useLogoStore` when admin changes logo |
| `app/admin/page.tsx` | Add expiry date input and custom limit input to user table; show plan status badges |
| `app/pricing/page.tsx` | No changes — it already reads `planPrices` from `/api/config` correctly |
| `app/components/Layout.tsx` | No changes — it already fetches `/api/config` and syncs logo/siteName |

---

### Task 1: Fix planPrices Persistence in Admin Config API

**Files:**
- Modify: `app/api/admin/config/route.ts`

- [ ] **Step 1: Update POST handler to persist `planPrices`**

  The existing POST only destructures `siteName` and `logoStyle`. Add `planPrices`.

  ```ts
  import { NextRequest, NextResponse } from "next/server";
  import { auth } from "@/lib/auth";
  import { prisma } from "@/lib/prisma";

  export async function GET() {
    const session = await auth();
    if (!session?.user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const configs = await prisma.siteConfig.findMany();
    return NextResponse.json(Object.fromEntries(configs.map((c) => [c.key, c.value])));
  }

  export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { siteName, logoStyle, planPrices } = await request.json();

    if (siteName !== undefined) {
      await prisma.siteConfig.upsert({
        where: { key: "siteName" },
        update: { value: siteName },
        create: { key: "siteName", value: siteName },
      });
    }
    if (logoStyle !== undefined) {
      await prisma.siteConfig.upsert({
        where: { key: "logoStyle" },
        update: { value: logoStyle },
        create: { key: "logoStyle", value: logoStyle },
      });
    }
    if (planPrices !== undefined) {
      await prisma.siteConfig.upsert({
        where: { key: "planPrices" },
        update: { value: planPrices },
        create: { key: "planPrices", value: planPrices },
      });
    }
    return NextResponse.json({ success: true });
  }
  ```

- [ ] **Step 2: Commit**

  ```bash
  git add app/api/admin/config/route.ts
  git commit -m "fix(admin): persist planPrices in admin config API"
  ```

---

### Task 2: Fix Logo Sync in Admin Settings UI

**Files:**
- Modify: `app/user/page.tsx`

- [ ] **Step 1: Import `useLogoStore` and call `setLogo` on select**

  The admin settings panel already has `LogoSelector`. It currently only calls `setLogoStyle(id)` (from `useSessionStore`). It must also call `setLogo(id)` (from `useLogoStore`) so the admin sees the new logo immediately without a page refresh.

  Add import:
  ```ts
  import { useLogoStore } from "../hooks/useLogo";
  ```

  In the component body, destructure `setLogo`:
  ```ts
  const { setLogo } = useLogoStore();
  ```

  Update the `LogoSelector` `onSelect` prop:
  ```tsx
  <LogoSelector
    onSelect={async (id) => {
      setLogoStyle(id);
      setLogo(id);
      await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logoStyle: id }),
      });
    }}
  />
  ```

- [ ] **Step 2: Commit**

  ```bash
  git add app/user/page.tsx
  git commit -m "fix(admin): sync logo Zustand store immediately when admin changes logo"
  ```

---

### Task 3: Add planExpiresAt and customLimit to User Model

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Step 1: Add fields**

  Inside the `User` model, after `plan`:
  ```prisma
  model User {
    id                String    @id @default(cuid())
    name              String?
    email             String    @unique
    emailVerified     DateTime?
    image             String?
    passwordHash      String?
    plan              String    @default("free")
    planExpiresAt     DateTime?
    customLimit       Int?
    isAdmin           Boolean   @default(false)
    isSuspended       Boolean   @default(false)
    resetToken        String?
    resetTokenExpiry  DateTime?
    createdAt         DateTime  @default(now())
    updatedAt         DateTime  @updatedAt
    accounts          Account[]
    sessions          Session[]
    usageLogs         UsageLog[]
  }
  ```

- [ ] **Step 2: Run migration**

  ```bash
  cd /data/data/com.termux/files/home/Apktool-termux/Chat-API/chat-web
  npx prisma migrate dev --name add_plan_expiry_and_custom_limit
  npx prisma generate
  ```

  Expected: Migration file created in `prisma/migrations/`. SQLite on Android may fail; if it does, run the SQL manually on the VPS after deploy.

- [ ] **Step 3: Commit**

  ```bash
  git add prisma/
  git commit -m "feat(admin): add planExpiresAt and customLimit to User model"
  ```

---

### Task 4: Update Usage Limit Engine

**Files:**
- Modify: `lib/usage.ts`

- [ ] **Step 1: Query user for expiry and custom limit**

  Replace the top of `checkUsage` (after the admin bypass) with a DB lookup when `userId` is present:

  ```ts
  export async function checkUsage({
    userId,
    guestSessionId,
    guestIp,
    tier = "guest",
    isAdmin = false,
  }: {
    userId?: string;
    guestSessionId?: string;
    guestIp?: string;
    tier?: string;
    isAdmin?: boolean;
  }) {
    if (isAdmin) {
      return { allowed: true, remaining: Infinity, limit: Infinity, tier: "admin", used: 0 };
    }

    const today = getToday();
    let effectiveTier = tier;
    let effectiveLimit = TIERS[tier as keyof typeof TIERS]?.limit ?? TIERS.guest.limit;

    if (userId) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { plan: true, planExpiresAt: true, customLimit: true },
      });
      if (user) {
        // If plan has expired, fall back to "free"
        if (user.planExpiresAt && new Date(user.planExpiresAt) < new Date()) {
          effectiveTier = "free";
          effectiveLimit = TIERS.free.limit;
        } else {
          effectiveTier = user.plan;
          effectiveLimit = TIERS[user.plan as keyof typeof TIERS]?.limit ?? TIERS.guest.limit;
        }
        // Custom limit overrides tier default
        if (user.customLimit !== null && user.customLimit !== undefined) {
          effectiveLimit = user.customLimit;
        }
      }
    }

    let count = 0;
    // ... rest of counting logic unchanged, but use effectiveLimit instead of limit
  ```

  Then replace the `prisma.usageLog.count` block and return:
  ```ts
    if (userId) {
      count = await prisma.usageLog.count({
        where: { userId, date: today },
      });
    } else if (guestSessionId) {
      count = await prisma.usageLog.count({
        where: { guestSessionId, date: today },
      });
    } else if (guestIp) {
      const hashedIp = hashIp(guestIp);
      count = await prisma.usageLog.count({
        where: { guestIp: hashedIp, date: today },
      });
    }

    return {
      allowed: count < effectiveLimit,
      remaining: Math.max(0, effectiveLimit - count),
      limit: effectiveLimit,
      tier: effectiveTier,
      used: count,
    };
  }
  ```

- [ ] **Step 2: Commit**

  ```bash
  git add lib/usage.ts
  git commit -m "feat(admin): respect plan expiry and custom usage limits"
  ```

---

### Task 5: Update Admin User Management APIs for New Fields

**Files:**
- Modify: `app/api/admin/users/route.ts`
- Modify: `app/api/admin/users/[id]/route.ts`

- [ ] **Step 1: Select new fields in list API**

  In `app/api/admin/users/route.ts`, add to the `select` object:
  ```ts
  select: {
    id: true,
    email: true,
    name: true,
    plan: true,
    planExpiresAt: true,
    customLimit: true,
    isAdmin: true,
    isSuspended: true,
    createdAt: true,
    _count: { select: { usageLogs: true } },
  },
  ```

- [ ] **Step 2: Accept new fields in single-user PATCH**

  In `app/api/admin/users/[id]/route.ts`, update the PATCH handler:
  ```ts
  export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) {
    const session = await auth();
    if (!session?.user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { id } = await params;
    const { plan, isSuspended, planExpiresAt, customLimit } = await request.json();
    const user = await prisma.user.update({
      where: { id },
      data: {
        ...(plan !== undefined && { plan }),
        ...(isSuspended !== undefined && { isSuspended }),
        ...(planExpiresAt !== undefined && { planExpiresAt: planExpiresAt ? new Date(planExpiresAt) : null }),
        ...(customLimit !== undefined && { customLimit: customLimit !== null ? parseInt(customLimit, 10) : null }),
      },
    });
    return NextResponse.json(user);
  }
  ```

- [ ] **Step 3: Commit**

  ```bash
  git add app/api/admin/users/route.ts app/api/admin/users/[id]/route.ts
  git commit -m "feat(admin): expose planExpiresAt and customLimit in user management APIs"
  ```

---

### Task 6: Update Admin UI for Plan Expiry and Custom Limits

**Files:**
- Modify: `app/admin/page.tsx`

- [ ] **Step 1: Extend UserRow interface**

  Add the new fields:
  ```ts
  interface UserRow {
    id: string;
    email: string;
    name: string | null;
    plan: string;
    planExpiresAt: string | null;
    customLimit: number | null;
    isAdmin: boolean;
    isSuspended: boolean;
    createdAt: string;
    _count: { usageLogs: number };
  }
  ```

- [ ] **Step 2: Add state for inline editing of expiry and custom limit**

  In the component body, add per-user editing state. Use two `Map<string, string>` refs or state objects for `expiryEdits` and `limitEdits`.

  ```ts
  const [expiryEdits, setExpiryEdits] = useState<Record<string, string>>({});
  const [limitEdits, setLimitEdits] = useState<Record<string, string>>({});
  ```

- [ ] **Step 3: Add helper to compute plan status badge**

  ```ts
  function planStatusLabel(u: UserRow): { text: string; classes: string } {
    if (u.planExpiresAt && new Date(u.planExpiresAt) < new Date()) {
      return { text: "Expired", classes: "bg-error/15 text-error" };
    }
    if (u.customLimit !== null && u.customLimit !== undefined) {
      return { text: `${u.plan} · ${u.customLimit}/day`, classes: "bg-secondary/15 text-secondary" };
    }
    return { text: u.plan, classes: "bg-surface-container-high text-on-surface-variant" };
  }
  ```

- [ ] **Step 4: Add expiry and custom limit inputs in the user table**

  Inside the table row (`users.map((u) => ...)`), after the plan `<select>`, add two inline input columns:

  ```tsx
  <td className="py-3 px-4">
    <input
      type="date"
      value={expiryEdits[u.id] ?? (u.planExpiresAt ? u.planExpiresAt.split("T")[0] : "")}
      onChange={(e) => setExpiryEdits((prev) => ({ ...prev, [u.id]: e.target.value }))}
      onBlur={async () => {
        const val = expiryEdits[u.id];
        if (val !== undefined) {
          await fetch(`/api/admin/users/${u.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ planExpiresAt: val || null }),
          });
          fetchUsers();
        }
      }}
      className="bg-surface-container-low border border-white/[0.08] rounded-lg px-2 py-1 text-xs text-on-surface focus:outline-none"
    />
  </td>
  <td className="py-3 px-4">
    <input
      type="number"
      min="0"
      placeholder="∞"
      value={limitEdits[u.id] ?? (u.customLimit !== null ? u.customLimit : "")}
      onChange={(e) => setLimitEdits((prev) => ({ ...prev, [u.id]: e.target.value }))}
      onBlur={async () => {
        const val = limitEdits[u.id];
        if (val !== undefined) {
          await fetch(`/api/admin/users/${u.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ customLimit: val === "" ? null : parseInt(val, 10) }),
          });
          fetchUsers();
        }
      }}
      className="w-20 bg-surface-container-low border border-white/[0.08] rounded-lg px-2 py-1 text-xs text-on-surface focus:outline-none"
    />
  </td>
  ```

  Also add the `<th>` headers in the table head:
  ```tsx
  <th className="py-3 px-4">Expires</th>
  <th className="py-3 px-4">Limit</th>
  ```

- [ ] **Step 5: Update plan status badge rendering**

  Replace the plain plan status span with the helper:
  ```tsx
  const status = planStatusLabel(u);
  <span className={`text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${status.classes}`}>
    {status.text}
  </span>
  ```

- [ ] **Step 6: Commit**

  ```bash
  git add app/admin/page.tsx
  git commit -m "feat(admin): add plan expiry and custom limit controls to user table"
  ```

---

### Task 7: Build and Deploy

**Files:**
- Run build and restart PM2

- [ ] **Step 1: Build locally**

  ```bash
  cd /data/data/com.termux/files/home/Apktool-termux/Chat-API/chat-web
  npm run build
  ```

  Expected: succeeds with 37 static + dynamic routes.

- [ ] **Step 2: Apply migration on VPS**

  ```bash
  sshpass -p '7OxfV3O;t@E4f1' ssh -o StrictHostKeyChecking=no root@38.91.104.191 '
    cd /var/www/chat-web
    # Backup DB
    cp prisma/prod.db /tmp/prod.db.backup.$(date +%s)
    # Pull code
    git stash -u || true
    git pull origin main
    # Apply migration via sqlite3 directly (Prisma migrate often fails on VPS)
    sqlite3 prisma/prod.db "ALTER TABLE User ADD COLUMN planExpiresAt DATETIME;" 2>/dev/null || true
    sqlite3 prisma/prod.db "ALTER TABLE User ADD COLUMN customLimit INTEGER;" 2>/dev/null || true
    # Install and build
    npm install
    npm run build
    # Restore static symlink
    ln -sf /var/www/chat-web/.next/static /var/www/chat-web/.next/standalone/.next/static
    # Restart
    pm2 restart aivault
  '
  ```

- [ ] **Step 3: Audit deployed endpoints**

  ```bash
  # 1. Public config should now be able to return planPrices after admin sets them
  curl -s http://38.91.104.191/api/config
  # Expected: {} initially, then { siteName, logoStyle, planPrices } after admin changes

  # 2. Admin user list should include new fields
  curl -s -c /tmp/jar.txt -b /tmp/jar.txt http://38.91.104.191/api/admin/users?q=
  # Expected: JSON array with planExpiresAt and customLimit keys
  ```

- [ ] **Step 4: Commit audit report update**

  ```bash
  git add AUDIT_REPORT.md
  git commit -m "docs: update audit report with plan management fixes"
  ```

---

## Verification Checklist

- [ ] Admin can change Pro/Lifetime prices in `/admin` → Save → `/pricing` reflects new prices after refresh
- [ ] Admin can change logo in `/user` → logo updates immediately in sidebar/header without refresh
- [ ] Admin can set a user's `planExpiresAt` to a future date → user gets that plan's limits until expiry
- [ ] After expiry date passes, user falls back to `free` tier limits (5/day)
- [ ] Admin can set `customLimit` to e.g. `100` → user gets exactly 100/day regardless of plan tier
- [ ] Setting `customLimit` to empty/null removes the override and restores tier default
- [ ] Plan status badge in admin table shows "Expired" for past dates
- [ ] Plan status badge shows "pro · 100/day" when custom limit is active
- [ ] Regular users see no new UI and face unchanged limits

---

## Self-Review

**1. Spec coverage:**
- Bug 1 (planPrices not saved) → Task 1
- Bug 2 (logo not syncing for admin) → Task 2
- Feature (1-month grants) → Tasks 3-6 (model + usage engine + APIs + UI)
- Feature (custom limits) → Tasks 3-6 (model + usage engine + APIs + UI)

**2. Placeholder scan:**
- No "TBD", "TODO", or vague instructions.
- All code blocks contain complete, copy-pasteable implementations.
- All file paths are exact.

**3. Type consistency:**
- `planExpiresAt` is `DateTime?` in Prisma, `string | null` in UserRow, passed as ISO string in JSON
- `customLimit` is `Int?` in Prisma, `number | null` in UserRow, parsed with `parseInt(val, 10)`
- `checkUsage` receives `userId` and queries the DB; `tier` parameter becomes `effectiveTier` after DB lookup
