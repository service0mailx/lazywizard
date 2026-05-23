# AI Vault — UI/UX Design Analysis & Improvement Plan

> **Status**: Pending approval. Do not implement until approved.
> **Date**: 2026-05-15
> **Scope**: Frontend/UI only. No backend, API, database, or auth changes.

---

## Table of Contents

1. [Phase 1 — UI/UX Discovery](#phase-1--uiux-discovery)
2. [Phase 2 — Design Diagnosis](#phase-2--design-diagnosis)
3. [Phase 3 — Page-by-Page UI Review](#phase-3--page-by-page-ui-review)
4. [Phase 4 — Design System Recommendation](#phase-4--design-system-recommendation)
5. [Phase 5 — UX Flow Review](#phase-5--ux-flow-review)
6. [Phase 6 — Improvement Plan](#phase-6--improvement-plan)
7. [Approval Checklist](#approval-checklist)

---

## Phase 1 — UI/UX Discovery

### What the App Currently Has

**Architecture**: Next.js 16 App Router with a single shared `Layout` component (`app/components/Layout.tsx`) that provides the sidebar, header, and main content shell. The home page (`app/page.tsx`) and auth pages (`login`, `signup`) are completely standalone and do NOT use this layout.

**Theme System**: CSS custom properties in `globals.css` with a `:root` light mode and `.dark` dark mode. Tailwind v4 `@theme inline` maps these to utility classes. Dark mode is the effective default (`html.dark`).

**Color Palette (Dark Mode)**:
- Background: `#02040a`
- Surface: `#0b1326`
- Surface containers: `#111828` -> `#13192b` -> `#1c2338` -> `#272f45`
- Primary: `#dcc8ff` (lavender)
- On-primary: `#24005a` (dark purple — good contrast)
- Secondary: `#56dcf5` (cyan)
- On-surface: `#e1e7f5` (light blue-white)
- On-surface-variant: `#94a0b8` (muted gray-blue)

**Typography**:
- Headings: Space Grotesk / Syne (`--font-space-grotesk`)
- Body: Plus Jakarta Sans / Inter (`--font-inter`)
- Mono: JetBrains Mono (`--font-geist-mono`)

**Icon System**: Google Material Symbols Outlined (loaded via CDN), used with `font-variation-settings: 'FILL' 1` for active states.

**Key Components**:
- `Layout.tsx` — sidebar + header + content shell
- `PageHeader.tsx` — 8 color variants (violet, pink, amber, emerald, cyan, red, blue, teal)
- `ErrorBanner.tsx` — glass panel with left border
- `ChatMessage.tsx` — markdown-rendered message bubbles
- `MessageInput.tsx` — textarea + action buttons
- `UsageBadge.tsx` — floating usage pill
- `UsageLimitModal.tsx` — modal overlay
- `ToolSelectorModal.tsx` — mobile bottom sheet
- `UsageRing.tsx` — SVG circular progress
- `PlanCard.tsx` — pricing plan card
- `PaymentHistory.tsx` — invoice list
- `StatsCard.tsx` — admin stat card
- `AuthCard.tsx` — login/signup form wrapper

### How It Compares to Stitch Design References

The Stitch `stitch_modern_ai_utility_hub/` directory contains ~40 design references. The key ones are:

- **`aivault_tool_first_homepage`** — Clean landing page with dark `#050505` background, `glass-panel` cards, `Plus Jakarta Sans` + `Syne` fonts, `Material Symbols`, violet/cyan gradients, 3-step "How It Works" section.
- **`aivault_user_dashboard`** — Bento grid layout (8+4 cols), `glass-card` utility, usage progress bar, recent activity list, "Start New Task" quick action, ambient glow orbs.
- **`aivault_refined_navigation_dashboard`** — Refined sidebar with `rounded-r-xl border-l-4` active states, header with search + notifications + avatar, bento grid dashboard.
- **`ai_chat_interface.html`** — Comprehensive Tailwind config with Material Design 3 tokens, `surface-container-low: #131b2e`, `primary-container: #a078ff`, `on-primary: #3c0091`.

**Key differences between Stitch references and current app**:
1. Stitch uses `glass-card` consistently; current app uses `glass-panel` but many pages recreate similar styles manually.
2. Stitch homepage has a clear 3-step "How It Works" section; current homepage jumps straight to tools.
3. Stitch dashboard uses a bento grid (8+4); current dashboard uses 8+4 but with different card styling.
4. Stitch uses `#050505` for homepage background; current uses `#0b0f19`.
5. Both use the same font families and icon system.

---

## Phase 2 — Design Diagnosis

### Critical Issues

#### 1. Theme Leakage — Hardcoded Colors Everywhere
The following files use hardcoded colors that bypass the design token system:
- `app/page.tsx`: `bg-[#0b0f19]`, `text-gray-300/400/500`, `bg-[#111827]/90`, `bg-[rgba(20,26,40,0.8)]`
- `app/(auth)/login/page.tsx`: `bg-[#0b0f19]`, `text-gray-400`
- `app/(auth)/signup/page.tsx`: `bg-[#0b0f19]`
- `app/components/ToolSelectorModal.tsx`: `bg-[#111827]/95`, `text-gray-400/600`
- `app/components/Logo.tsx`: Selected state uses `shadow-[0_0_15px_rgba(208,188,255,0.15)]` — hardcoded lavender

**Why it matters**: These pages will never adapt to light mode or theme changes. Any global color update requires editing 6+ files individually.

#### 2. Missing Tailwind Tokens
`globals.css` defines `--success` and `--warning` CSS variables but does NOT include them in the `@theme inline` block. This means `text-success`, `bg-success`, `text-warning`, `bg-warning` do not compile.

**Evidence**: Pages fall back to hardcoded `green-400/500` for success states (Image page "Saved" badge, Downloader success border, Spotify "Ready" status).

#### 3. Button Style Fragmentation
Primary CTAs use 6+ different gradient styles:
- Home/Auth: `from-violet-500 to-blue-500`
- Image: `from-pink-500 to-violet-500`
- Transcript: `from-amber-500 to-orange-500`
- Downloader: `from-emerald-500 to-teal-500`
- Spotify: `from-cyan-500 to-blue-500`
- App nav: `bg-primary` (solid lavender)

**Why it matters**: No unified "primary action" abstraction. Changing the brand accent requires touching every tool page.

#### 4. Sidebar Active State Layout Shift
Active nav items gain `border-l-4 border-primary` + `font-bold`. Inactive items have `border-l-4 border-transparent` + normal weight.
- Border width change: 0px -> 4px causes horizontal shift
- Font weight change: normal -> bold causes text reflow (different glyph widths)

**Why it matters**: The navigation "jumps" when users click between items. It feels unpolished.

#### 5. Poor Contrast on Small Text
- `text-[11px]` labels (workspace section, badges) in `text-on-surface-variant` (`#94a0b8`) on dark surfaces may fail WCAG AA contrast.
- `text-[10px]` badges ("Most Popular", plan labels) in `text-on-surface-variant/80` are even worse.

#### 6. Success/Error Colors Inconsistent
- Downloader success uses `border-green-500/20` + `text-green-400` (hardcoded)
- Spotify "Ready" uses `bg-green-400` (hardcoded)
- Admin success alerts use `bg-success/10` (this works because the CSS var exists, but Tailwind class doesn't)
- The app has no unified success/error/warning color tokens in the Tailwind theme

#### 7. Homepage is Disconnected from App Theme
The home page uses its own color palette (`#0b0f19`, `#111827`, gray scales). When a user navigates from the home page to `/dashboard`, the background subtly shifts from `#0b0f19` to `#02040a`, and the card styles change. This feels like two different apps.

#### 8. Tool Selector Modal is Hardcoded Dark
`bg-[#111827]/95` with `text-gray-400` — this will be unreadable in light mode and uses colors not in the design system.

#### 9. Z-Index Complexity
- Modal backdrop: `z-[80]`
- Usage limit modal: `z-[70]`
- Mobile hamburger: `z-[60]`
- Sidebar: `z-50`
- Header: `z-30`

This stacking works but is brittle. A single change could break overlays.

#### 10. Auth Page Link Colors Inconsistent
Login/signup pages use `text-violet-400` for links instead of `text-primary` (`#dcc8ff`). The violet is brighter and draws more attention than intended for secondary links.

---

## Phase 3 — Page-by-Page UI Review

### Home Page (`app/page.tsx`)

**What looks good**:
- The gradient text hero ("Your AI Supervault") is eye-catching
- The radial glow orbs create depth
- Tool cards have distinct per-tool gradients
- The gradient border trick on the input area is visually interesting

**What looks weak**:
- The entire page is visually disconnected from the app. Different background, different card styles, different gray scale.
- No "How It Works" section (Stitch reference has this).
- The trust row (`Privacy First`, `No Watermarks`, etc.) is cramped on mobile.
- `text-gray-400` subtitle lacks the subtlety of `text-on-surface-variant`.
- The "Upgrade" CTA card uses the same gradient border trick but feels visually heavy.

**What should be improved**:
- Unify with app theme tokens
- Add a 3-step "How It Works" section (Stitch reference)
- Replace hardcoded grays with theme tokens
- Make tool cards use `glass-panel` instead of manual rgba

**Files involved**: `app/page.tsx`

---

### Dashboard (`app/dashboard/page.tsx`)

**What looks good**:
- Bento grid layout (8+4) follows Stitch reference
- Usage stats card with progress bar is clear
- Quick actions grid is useful
- Recent Activity list is scannable

**What looks weak**:
- The `glass-panel` cards inside `glass-panel` cards create too much nesting. The stat mini-cards (`Used`, `Limit`, `Remaining`) are `glass-panel` inside a `glass-panel`, which causes visual blurring accumulation.
- The "View Details" link is just text — it doesn't look like a clickable action.
- The low-usage warning banner (`bg-error/10`) is good but the "Upgrade" button inside it uses `bg-error` which is alarming for a CTA.
- Quick action icons are small (`w-10 h-10`) and the labels below are very close.
- Recent Activity empty state uses a floating animation that feels like a placeholder.

**What should be improved**:
- Use solid `bg-surface-container` for inner stat cards instead of nested `glass-panel`
- Make "View Details" a proper button or ghost link with icon
- Change upgrade CTA color to `primary` instead of `error`
- Increase quick action icon size and spacing
- Remove floating animation from empty state

**Files involved**: `app/dashboard/page.tsx`

---

### Sidebar / Navigation (`app/components/Layout.tsx`)

**What looks good**:
- Glassmorphism sidebar with backdrop blur
- Material Symbols icons with filled states
- Workspace label and "New Prompt" button
- Clean bottom section with user info

**What looks weak**:
- **Active state layout shift**: `border-l-4 border-primary` + `font-bold` causes reflow
- "Power User Mode" text is static and meaningless — it's just a label
- The mobile hamburger button (`z-[60]`) is visually heavy
- Admin nav item uses `error` color when active — this makes the admin link look like it's broken/dangerous
- Search dropdown has no max-height or scroll — could overflow on small screens

**What should be improved**:
- Replace `border-l-4` with `bg-primary-container/15` + `text-primary` for active state (no layout shift)
- Remove `font-bold` from active nav — use `font-semibold` consistently
- Change "Power User Mode" to something dynamic or remove it
- Admin active state should use `primary` or `surface-variant`, not `error`
- Add `max-h-[50vh] overflow-y-auto` to search dropdown

**Files involved**: `app/components/Layout.tsx`

---

### Header / Top Navigation (`app/components/Layout.tsx`)

**What looks good**:
- Sticky header with backdrop blur
- Desktop search bar with icon
- User avatar + notification/settings icons

**What looks weak**:
- Mobile header shows the logo twice (hamburger triggers sidebar, but header also shows logo)
- The search bar uses `border-white/[0.08]` which is inconsistent with tool page inputs
- Notification and settings icons are just decorative (no functionality)

**What should be improved**:
- Hide header logo on mobile when sidebar hamburger is present
- Standardize search input border to `border-outline-variant/30`
- Either implement notifications/settings or hide those icons

**Files involved**: `app/components/Layout.tsx`

---

### Chat Page (`app/chat/page.tsx`)

**What looks good**:
- Clean message stream with user/assistant avatars
- Auto-scroll to bottom
- Markdown rendering with code blocks
- Usage badge floating in corner

**What looks weak**:
- Empty state suggestion buttons are very subtle (`bg-white/5`) — they don't look clickable
- The `TypingIndicator` is a simple dot animation — could be more branded
- `UsageBadge` is fixed position and can overlap content on small screens
- Message input action buttons (image, upload, search, youtube) are tiny (`h-9 w-9`) and lack labels

**What should be improved**:
- Make suggestion buttons more prominent with `bg-surface-container` + border
- Brand the typing indicator with `secondary` color
- Move `UsageBadge` into the header or make it collapsible
- Add tooltips or labels to action buttons, or use a dropdown menu

**Files involved**: `app/chat/page.tsx`, `app/components/MessageInput.tsx`, `app/components/ChatMessage.tsx`

---

### Image Generator (`app/image/page.tsx`)

**What looks good**:
- `PageHeader` with pink variant is visually distinct
- Gradient border input area matches tool branding
- Result card with decorative blur orb
- Example prompts in empty state

**What looks weak**:
- **"Saved" badge uses hardcoded `green-400` + `green-500`** — not in design system
- Download button uses gradient text (`bg-clip-text`) which is hard to read on some backgrounds
- Expiry badge is small and easy to miss
- The "Examples" section uses hardcoded `bg-white/5` colors

**What should be improved**:
- Replace `green-400/500` with `success` token
- Make download button a solid `bg-primary` button with icon
- Increase expiry badge visibility
- Use `bg-surface-container` for example buttons

**Files involved**: `app/image/page.tsx`

---

### Media Transcript (`app/transcript/page.tsx`)

**What looks good**:
- Source tabs (YouTube, Facebook, Direct) with amber theme
- CRT scanline effect in status panel is a nice touch
- Status dot animation (`animate-pulse`)

**What looks weak**:
- **Status "Ready" uses `bg-green-400`** — hardcoded
- The CRT scanline overlay reduces text readability
- Output panel empty state uses a spinning border animation that looks like a loading indicator (confusing when it's actually empty)
- Error state uses `bg-destructive/10` but the border is `border-destructive/15` which is barely visible

**What should be improved**:
- Replace `green-400` with `success` token
- Reduce CRT scanline opacity or remove it when text is present
- Empty state should be static (no animation)
- Error border should be `border-destructive/30` for visibility

**Files involved**: `app/transcript/page.tsx`

---

### Social Downloader (`app/downloader/page.tsx`)

**What looks good**:
- Platform pills (YouTube, TikTok, etc.) are clear
- Format toggle buttons are intuitive
- Success state shows download info

**What looks weak**:
- **Success border uses `border-green-500/20`** — hardcoded
- Success icon uses `text-green-400` — hardcoded
- Platform pills are very small (`px-3 py-1.5 text-xs`)
- The format toggle active state uses a gradient that clashes with the emerald tool theme

**What should be improved**:
- Replace all `green-*` with `success` token
- Increase platform pill size to `text-sm`
- Make format toggle use `bg-primary` for active state instead of tool gradient

**Files involved**: `app/downloader/page.tsx`

---

### Spotify Downloader (`app/spotify/page.tsx`)

**What looks good**:
- Clean two-column layout
- Custom checkbox for track selection
- Toggle switch for download options
- Track list with album art placeholders

**What looks weak**:
- **"Ready" status dot uses `bg-green-400`** — hardcoded
- **Selected tracks use `bg-cyan-500/10`** which is tool-specific but not using primary token
- Album art placeholders are just empty `bg-surface-container-highest` squares — they look broken
- Download single track button is tiny
- The "About" card at the bottom is unnecessary and takes up space

**What should be improved**:
- Replace `green-400` with `success`
- Use `bg-primary/10` for selected tracks (unify with app theme)
- Add a music note icon or placeholder image for album art
- Increase track action button sizes
- Remove or collapse the "About" card

**Files involved**: `app/spotify/page.tsx`

---

### Billing Page (`app/billing/page.tsx`)

**What looks good**:
- `UsageRing` SVG animation is polished
- Plan cards are clean with "Most Popular" badge
- Checkout success/cancel banners are helpful
- Payment history list is scannable

**What looks weak**:
- The `UsageRing` uses hardcoded hex colors (`#d0bcff`, `#50d7f0`, `#ffb4ab`) instead of tokens
- Plan comparison grid is cramped on mobile
- The "Manage Subscription" button is `bg-primary/10` — it's a ghost button, not a primary CTA
- Payment history empty state has no illustration

**What should be improved**:
- Map `UsageRing` colors to `primary`, `secondary`, `error` tokens
- Add horizontal scroll or stacked layout for mobile plan cards
- Make "Manage Subscription" a solid `bg-primary` button
- Add an empty state illustration for payment history

**Files involved**: `app/billing/page.tsx`, `app/components/billing/UsageRing.tsx`, `app/components/billing/PlanCard.tsx`

---

### Pricing Page (`app/pricing/page.tsx`)

**What looks good**:
- Simple 3-column grid
- Highlighted plan has glow shadow
- Feature lists with check icons

**What looks weak**:
- The highlighted plan glow shadow (`shadow-[0_0_30px_rgba(208,188,255,0.1)]`) is very subtle — barely visible
- Price comparison doesn't show savings (e.g., "Save 40% vs monthly")
- No FAQ section

**What should be improved**:
- Increase glow shadow opacity or add a subtle border
- Add a "Best Value" or savings callout for Lifetime
- Add a compact FAQ section below the plans

**Files involved**: `app/pricing/page.tsx`

---

### Login / Signup (`app/(auth)/login/page.tsx`, `signup/page.tsx`)

**What looks good**:
- Glassmorphism auth card with gradient border
- Background glow orbs create atmosphere
- Error messages are styled consistently
- Loading state with spinner

**What looks weak**:
- **Background is hardcoded `bg-[#0b0f19]`** — not theme-aware
- **"Back to Home" link uses `text-gray-400`** — not a theme token
- **Auth card links use `text-violet-400`** instead of `text-primary`
- No "Forgot password?" link on the login page (there is a separate page but no link)
- The gradient border is a complex `absolute inset-[-2px]` trick — fragile

**What should be improved**:
- Use `bg-background` for auth page background
- Replace all `text-gray-*` with `text-on-surface-variant`
- Replace `text-violet-400` with `text-primary`
- Add "Forgot password?" link to login card
- Consider using a solid `border-primary/30` instead of gradient border trick

**Files involved**: `app/(auth)/login/page.tsx`, `app/(auth)/signup/page.tsx`, `app/components/AuthCard.tsx`

---

### Admin Page (`app/admin/page.tsx`)

**What looks good**:
- Stats cards with color-coded icons
- Charts with Recharts (area + pie)
- User table with sortable columns
- Bulk actions (select all, suspend, delete)

**What looks weak**:
- Chart tooltips use hardcoded `rgba(15,15,25,0.95)` and `#9ca3af`
- Chart grid lines use `rgba(255,255,255,0.06)` — not a token
- Mobile card view duplicates all table logic
- The pricing settings section is visually disconnected from the rest
- Site config section has no visual hierarchy

**What should be improved**:
- Replace chart hardcoded colors with theme tokens
- Extract mobile cards into a separate component
- Group pricing settings and site config into a "Settings" tab or section
- Add visual separators between stats, charts, and table

**Files involved**: `app/admin/page.tsx`, `app/components/admin/StatsCard.tsx`, `app/components/admin/UserChart.tsx`

---

## Phase 4 — Design System Recommendation

### Unified Color Palette

**Backgrounds**:
- `bg-background`: `#02040a` (main background)
- `bg-surface`: `#0b1326` (elevated surfaces)
- `bg-surface-container`: `#13192b` (cards, panels)
- `bg-surface-container-high`: `#1c2338` (hover states, dropdowns)
- `bg-surface-container-highest`: `#272f45` (inputs, active states)

**Text Colors**:
- `text-on-surface`: `#e1e7f5` (primary text)
- `text-on-surface-variant`: `#94a0b8` (secondary text, descriptions)
- `text-outline`: `#5e6880` (borders, dividers)
- `text-outline-variant`: `#3a4158` (subtle borders)

**Primary (Lavender)**:
- `bg-primary`: `#d0bcff`
- `text-on-primary`: `#24005a` (dark purple — **high contrast**)
- `bg-primary-container`: `#a078ff`
- `text-on-primary-container`: `#ede4ff`

**Secondary (Cyan)**:
- `bg-secondary`: `#56dcf5`
- `text-on-secondary`: `#002f36` (dark teal — **high contrast**)

**Success (Green)**:
- `bg-success`: `#4ade80` (new token)
- `text-on-success`: `#064e3b` (dark green)
- `bg-success-container`: `#14532d`

**Warning (Amber)**:
- `bg-warning`: `#fbbf24`
- `text-on-warning`: `#451a03`
- `bg-warning-container`: `#78350f`

**Error (Red)**:
- `bg-error`: `#ffb4ab`
- `text-on-error`: `#690005`

### Critical Rule — Lavender Buttons

Any `bg-primary` button MUST use `text-on-primary` (`#24005a`).

```
background: #D8C4F6;   /* or #d0bcff */
text/icon: #1E1B4B;    /* or #24005a */

Hover:
background: #C4A7F2;   /* slightly darker lavender */
text/icon: #111827;      /* near-black */
```

Do NOT use `#DAE2FD`, `#E0E7FF`, `#EEF2FF`, white, or `opacity-50` on lavender buttons.

### Card Styles

**Standard Card** (`glass-panel`):
```css
background: rgba(19, 25, 43, 0.6);
backdrop-filter: blur(16px) saturate(1.2);
border: 1px solid rgba(255, 255, 255, 0.08);
border-radius: 1rem; /* 16px */
box-shadow: none;
```

**Elevated Card** (for highlighted plans, CTAs):
```css
background: rgba(19, 25, 43, 0.75);
border: 1px solid rgba(208, 188, 255, 0.15);
box-shadow: 0 0 30px rgba(208, 188, 255, 0.08);
```

**Inner Card** (for stat mini-cards inside larger cards):
```css
background: #0b1326; /* solid surface, NOT glass */
border: 1px solid rgba(255, 255, 255, 0.04);
border-radius: 0.75rem;
```

### Button Styles

**Primary Button** (CTA, submit):
```
bg-primary text-on-primary
rounded-xl px-6 py-3
font-semibold
hover: bg-primary-fixed-dim (#c4a7f2)
active: scale-[0.98]
```

**Secondary Button** (ghost actions, filters):
```
bg-transparent text-on-surface-variant
border border-outline-variant/30
rounded-xl px-4 py-2.5
hover: bg-surface-container-high/50 text-on-surface
```

**Tertiary Button** (icon-only, small actions):
```
w-10 h-10 rounded-full
flex items-center justify-center
text-on-surface-variant
hover: bg-surface-container-high text-on-surface
```

**Danger Button**:
```
bg-error text-on-error
hover: bg-error/90
```

### Input Field Style

```css
background: #0b1326;
border: 1px solid rgba(255, 255, 255, 0.08);
border-radius: 0.75rem;
padding: 0.75rem 1rem;
color: #e1e7f5;
placeholder-color: #5e6880;

focus:
  border-color: #56dcf5;
  box-shadow: 0 0 0 3px rgba(86, 220, 245, 0.15);
```

### Typography Scale

| Token | Size | Weight | Use |
|-------|------|--------|-----|
| `font-display` | 48px / 36px mobile | 700 | Hero headlines |
| `font-headline` | 32px / 24px mobile | 600 | Page titles |
| `font-title` | 20px | 600 | Card titles, section headers |
| `font-body` | 16px | 400 | Body text, descriptions |
| `font-body-sm` | 14px | 400 | Secondary text, labels |
| `font-label` | 12px | 600 | Badges, chips, uppercase labels |

### Spacing Rules

- Container max-width: `1280px`
- Page padding: `24px` desktop, `16px` mobile
- Card padding: `24px` desktop, `16px` mobile
- Card gap: `16px`
- Section gap: `32px`
- Inner element gap: `12px`

### Border Radius Rules

- Cards: `16px` (`rounded-2xl`)
- Buttons: `12px` (`rounded-xl`)
- Inputs: `12px` (`rounded-xl`)
- Badges/Chips: `9999px` (`rounded-full`)
- Avatars: `12px` (`rounded-xl`) or `full` for circular
- Icons in containers: `12px` (`rounded-xl`)

### Shadow/Glow Rules

- No default shadows on cards (glassmorphism provides depth)
- Elevated cards: `0 0 30px rgba(208, 188, 255, 0.08)`
- Primary button hover glow: `0 0 20px rgba(208, 188, 255, 0.15)`
- Focus rings: `0 0 0 3px rgba(86, 220, 245, 0.15)`

### Icon Sizing Rules

- Navigation icons: `22px` (with `text-[22px]` override)
- Header action icons: `20px`
- Card icons: `24px` inside `40px` container
- Small action icons: `18px`
- Button icons: `16px` with `gap-2` spacing

### Mobile Responsiveness Rules

- Sidebar: hidden by default, `w-64` when open, overlay backdrop at `z-40`
- Header: `h-[60px]` mobile, `h-[72px]` desktop
- Main content: `pt-[60px]` mobile, `pt-[72px]` desktop
- Grid: single column mobile, `lg:grid-cols-12` desktop
- Tool cards: 2-col mobile, 5-col desktop
- Auth card: full-width mobile with `mx-4` padding

---

## Phase 5 — UX Flow Review

### Current User Journey

1. **Landing on home page**
   - User sees hero with "Your AI Supervault"
   - Sees tool grid with 5 tools
   - Can type in the input area or click a tool card
   - **Issue**: The homepage doesn't explain WHAT AI Vault does. It assumes the user knows.

2. **Choosing a tool**
   - Desktop: type query -> select tool -> click Start
   - Mobile: type query -> tap tool selector -> select tool -> tap Start
   - **Issue**: The tool selector on mobile is a bottom sheet that feels slow. The input area doesn't clearly show which tool is selected.

3. **Using a tool**
   - User navigates to tool page
   - Inputs data (URL, prompt, etc.)
   - Clicks submit
   - **Issue**: Some tools (transcript, spotify) show a status panel with technical language ("Waiting", "Processing", "Downloading") but no progress percentage or time estimate.

4. **Receiving results**
   - Chat: streaming text response
   - Image: generated image with download button
   - Transcript: text output with copy button
   - Downloader: direct file download
   - **Issue**: No clear "success" feedback beyond the result appearing. No toast notifications.

5. **Viewing activity**
   - Dashboard shows recent activity list
   - History page shows full activity with filters
   - **Issue**: Activity items are not clickable. Tapping them does nothing. The user can't jump back to a previous chat or re-download an image.

6. **Managing account**
   - Billing page shows usage and plans
   - User can upgrade via Stripe
   - **Issue**: No clear indication of what features each plan unlocks beyond usage limits.

### Confusing/Incomplete UX Areas

1. **Guest users don't know their limit**
   - The `UsageBadge` is small and hidden in chat
   - No prominent "3 uses remaining" indicator on the home page

2. **No "How It Works"**
   - New users don't know the 3-step flow (Select Tool -> Input -> Results)
   - Stitch reference has this clearly

3. **Activity items are dead**
   - Clicking a history item should navigate to that tool with the previous input
   - Currently they are just text rows

4. **Search in header is non-functional**
   - The header search bar in `Layout.tsx` searches nav items only — it doesn't search history or content
   - Users expect it to work like a global search

5. **Tool pages have no "back" button**
   - If a user lands on `/image` from an external link, there's no obvious way to get to the dashboard
   - The sidebar is collapsed on mobile until they find the hamburger

6. **No onboarding**
   - First-time users see the dashboard with "Power User Mode" and no guidance
   - No tooltip tour or empty state explanation

---

## Phase 6 — Improvement Plan

### Phase 1: Fix Readability and Contrast
**Goal**: Ensure all text meets WCAG AA contrast and lavender buttons use dark text.

**What needs improving**:
- Add `success` and `warning` tokens to `@theme inline` in `globals.css`
- Replace all `text-gray-300/400/500` with theme tokens
- Replace all `green-400/500` with `success` token
- Ensure `bg-primary` buttons use `text-on-primary`
- Increase `text-[10px]` badges to `text-xs` minimum

**Why it matters**: Accessibility and visual consistency. Hardcoded colors break the theme system.

**Files affected**: `app/globals.css`, `app/page.tsx`, `app/(auth)/*`, `app/image/page.tsx`, `app/downloader/page.tsx`, `app/spotify/page.tsx`, `app/transcript/page.tsx`, `app/components/ToolSelectorModal.tsx`

**Design changes**:
- Add to `@theme inline`:
  ```
  --color-success: var(--success);
  --color-warning: var(--warning);
  ```
- Replace `text-gray-400` -> `text-on-surface-variant`
- Replace `text-green-400` -> `text-success`
- Replace `border-green-500/20` -> `border-success/20`

**Testing checklist**:
- [ ] All text readable on all backgrounds
- [ ] No hardcoded Tailwind gray classes remain
- [ ] Lavender buttons show dark text
- [ ] Success states visible on dark backgrounds

**Risk level**: Low (color swaps only, no layout changes)

---

### Phase 2: Improve Layout and Spacing
**Goal**: Standardize spacing, reduce nesting, fix layout shifts.

**What needs improving**:
- Sidebar active state layout shift (border-l-4 + font-bold)
- Nested `glass-panel` inside `glass-panel` on dashboard
- Inconsistent page padding between home page and app pages
- Mobile hamburger visual weight

**Why it matters**: Layout shifts feel unprofessional and nested glass causes blur accumulation.

**Files affected**: `app/components/Layout.tsx`, `app/dashboard/page.tsx`, `app/page.tsx`

**Design changes**:
- Sidebar active: use `bg-primary-container/15 rounded-r-xl` instead of `border-l-4`
- Remove `font-bold` from active nav — use `font-semibold` consistently
- Dashboard stat cards: use `bg-surface-container` instead of `glass-panel`
- Standardize all app pages to `p-6 md:p-8` padding
- Mobile hamburger: reduce to `w-10 h-10` with `bg-surface-container/50`

**Testing checklist**:
- [ ] Sidebar navigation feels smooth (no jumps)
- [ ] Dashboard cards don't have double blur
- [ ] Page padding consistent across all pages
- [ ] Mobile hamburger doesn't overlap content

**Risk level**: Low-Medium (layout changes but same structure)

---

### Phase 3: Improve Buttons, Inputs, and Icons
**Goal**: Unify button styles and improve input readability.

**What needs improving**:
- 6+ different CTA gradient styles
- Input borders inconsistent (`border-white/[0.08]` vs `border-outline-variant/30`)
- Action buttons too small (`h-9 w-9`)
- Tool selector modal hardcoded colors

**Why it matters**: Users need to recognize primary actions instantly. Fragmented styles confuse hierarchy.

**Files affected**: `app/page.tsx`, `app/chat/page.tsx`, `app/components/MessageInput.tsx`, `app/components/ToolSelectorModal.tsx`, all tool pages

**Design changes**:
- **Unified primary CTA**: `bg-primary text-on-primary rounded-xl px-6 py-3`
- Tool-specific accents should be decorative (icon color, header gradient) not on the CTA button
- Standardize all inputs to `border-outline-variant/30` with `focus:border-secondary`
- Increase action buttons to `w-11 h-11` with `rounded-xl`
- ToolSelectorModal: use `bg-surface-container-highest` + `text-on-surface-variant`

**Testing checklist**:
- [ ] Primary CTA looks the same on every page
- [ ] All inputs have consistent focus states
- [ ] Action buttons are thumb-friendly on mobile
- [ ] Tool selector modal uses theme tokens

**Risk level**: Medium (button color changes affect user recognition)

---

### Phase 4: Improve Homepage and CTA Flow
**Goal**: Connect homepage to app theme and guide new users.

**What needs improving**:
- Home page hardcoded dark palette
- No "How It Works" section
- No clear guest usage indicator
- No onboarding for first-time users

**Why it matters**: The homepage is the first impression. It should explain the product.

**Files affected**: `app/page.tsx`, `app/components/Layout.tsx` (header integration)

**Design changes**:
- Replace `bg-[#0b0f19]` with `bg-background`
- Replace all hardcoded card backgrounds with `glass-panel`
- Add 3-step "How It Works" section (from Stitch reference)
- Add prominent guest usage pill: "3 free uses today" with `bg-primary/10`
- Add "Get Started" primary CTA that scrolls to tools or opens chat

**Testing checklist**:
- [ ] Homepage background matches app background
- [ ] "How It Works" section visible on mobile
- [ ] Guest users see usage limit clearly
- [ ] CTA scrolls or navigates correctly

**Risk level**: Medium (structural changes to homepage)

---

### Phase 5: Improve Dashboard Cards and Recent Activity Design
**Goal**: Make the dashboard more informative and interactive.

**What needs improving**:
- Stat cards are nested glass
- Recent Activity items are not clickable
- "Upgrade" CTA inside error banner uses alarming color
- No visual separation between sections

**Why it matters**: Dashboard is the user's home base. It should feel alive and useful.

**Files affected**: `app/dashboard/page.tsx`, `app/hooks/useActivityStore.ts`

**Design changes**:
- Stat cards: solid `bg-surface-container` with `border-outline-variant/20`
- Recent Activity: make items clickable with `cursor-pointer`, add `hover:bg-surface-container-high`
- Activity items should navigate to the relevant tool
- Move "Upgrade" CTA out of error banner — use a separate `bg-primary` banner
- Add section dividers or headings with more spacing

**Testing checklist**:
- [ ] Stat cards readable without blur accumulation
- [ ] Activity items navigate to correct tool
- [ ] Upgrade CTA doesn't look like an error
- [ ] Section spacing feels breathable

**Risk level**: Medium (requires adding navigation logic to activity items)

---

### Phase 6: Improve Sidebar/Header/Navigation
**Goal**: Make navigation smoother and more functional.

**What needs improving**:
- Sidebar active state jump
- Header search only searches nav items (not useful)
- Notification/settings icons are decorative
- Admin nav uses error color

**Why it matters**: Navigation is used on every page. It must feel responsive and trustworthy.

**Files affected**: `app/components/Layout.tsx`

**Design changes**:
- Active nav: `bg-primary-container/15 rounded-r-xl` + `font-semibold`
- Admin nav active: `bg-secondary-container/15 text-secondary` (not error)
- Header search: either implement global search or replace with page title
- Remove decorative notification/settings icons OR implement them
- Add "Back to Dashboard" breadcrumb on tool pages (mobile)

**Testing checklist**:
- [ ] Sidebar navigation feels smooth
- [ ] Admin link doesn't look dangerous
- [ ] Header doesn't show redundant elements
- [ ] Mobile users can navigate back easily

**Risk level**: Low-Medium (navigation changes, may need new components)

---

### Phase 7: Improve Mobile Responsiveness
**Goal**: Ensure all pages work well on small screens.

**What needs improving**:
- Tool pages grid breaks awkwardly on tablet
- Chat message avatars take too much space
- Usage badge overlaps content
- Tool selector bottom sheet is slow

**Why it matters**: Many users will access AI Vault on mobile.

**Files affected**: `app/chat/page.tsx`, `app/components/MessageInput.tsx`, `app/components/UsageBadge.tsx`, `app/components/ToolSelectorModal.tsx`, all tool pages

**Design changes**:
- Chat: reduce avatar to `w-8 h-8` on mobile, increase message padding
- UsageBadge: move to header on mobile or make collapsible
- ToolSelectorModal: use a simple dropdown instead of bottom sheet
- Tool pages: ensure single-column layout on mobile with proper spacing

**Testing checklist**:
- [ ] Chat readable on iPhone SE
- [ ] Tool pages don't require horizontal scroll
- [ ] Usage indicator visible but not obstructive
- [ ] Tool selector opens instantly

**Risk level**: Medium (mobile layout changes)

---

### Phase 8: Final Design Polish and Accessibility Review
**Goal**: Ensure the app feels premium and is accessible to all users.

**What needs improving**:
- Missing focus-visible rings on some buttons
- No reduced-motion support
- Chart colors not theme-aware
- No `prefers-color-scheme` support

**Why it matters**: Polish separates good apps from great apps.

**Files affected**: All components, `app/globals.css`, `app/layout.tsx`

**Design changes**:
- Add `focus-visible:ring-2 focus-visible:ring-secondary/40` to ALL interactive elements
- Add `@media (prefers-reduced-motion: reduce)` to disable animations
- Replace chart hardcoded colors with theme tokens
- Add `prefers-color-scheme` detection to `layout.tsx`

**Testing checklist**:
- [ ] Keyboard navigation works on all pages
- [ ] Animations disabled when user prefers reduced motion
- [ ] Charts match theme colors
- [ ] System dark mode preference respected

**Risk level**: Low (additive changes, no breaking changes)

---

## Approval Checklist

**Do not proceed with implementation until you approve this plan.**

Reply with which phases you want to proceed with, or say **"full plan"** if you want all 8 phases implemented in order.

Key decisions needed from you:

1. **Should the homepage use the same theme tokens as the app?** (Currently hardcoded separate palette)
2. **Should all primary CTAs use the same lavender button style?** (Currently each tool has its own gradient)
3. **Should Recent Activity items be clickable and navigate to tools?** (Currently they are static)
4. **Should I add a "How It Works" section to the homepage?** (Stitch reference has this)
5. **Should I implement the 3-step homepage redesign from the Stitch reference?**

**Approved by**: _________________  
**Date**: _________________  
**Phases approved**: _________________
