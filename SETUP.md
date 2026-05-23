# LazyWizard — Complete Server Setup Guide

> Full installation guide for deploying LazyWizard on a fresh VPS or cloud host.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Server Requirements](#server-requirements)
3. [System Packages](#system-packages)
4. [PostgreSQL Setup](#postgresql-setup)
5. [App Installation](#app-installation)
6. [Environment Variables](#environment-variables)
7. [Prisma / Database Schema](#prisma--database-schema)
8. [Building the App](#building-the-app)
9. [PM2 Process Manager](#pm2-process-manager)
10. [Nginx Reverse Proxy](#nginx-reverse-proxy)
11. [SSL with Let's Encrypt](#ssl-with-lets-encrypt)
12. [Stripe Configuration](#stripe-configuration)
13. [Google OAuth Setup](#google-oauth-setup)
14. [Email Setup (SMTP / Resend)](#email-setup-smtp--resend)
15. [Admin Account Setup](#admin-account-setup)
16. [Feature Reference](#feature-reference)
17. [Deploy Script Usage](#deploy-script-usage)
18. [Troubleshooting](#troubleshooting)

---

## Architecture Overview

```
Browser
   │
   ▼
nginx (port 443 / 80) — SSL termination, static files
   │
   ▼
Next.js standalone server (port 3000, PM2 process)
   │
   ├── PostgreSQL (local, port 5432)
   ├── Stripe API (payments)
   ├── Google OAuth
   ├── Gmail SMTP / Resend (email)
   ├── ffmpeg (video/audio conversion)
   ├── LibreOffice headless (document conversion)
   ├── yt-dlp (YouTube / media download)
   ├── faster-whisper (AI transcription)
   └── demucs (vocal remover)
```

**Stack:**
- **Framework**: Next.js 16.2.5 (App Router, standalone output)
- **Auth**: NextAuth v5 beta.31 (JWT strategy)
- **Database**: PostgreSQL + Prisma ORM
- **Payments**: Stripe
- **Email**: Nodemailer (SMTP) or Resend API
- **UI**: Tailwind CSS, Framer Motion, Radix UI

---

## Server Requirements

| Resource | Minimum | Recommended |
|----------|---------|-------------|
| CPU | 1 vCPU | 2 vCPU |
| RAM | 1 GB | 2 GB |
| Disk | 20 GB | 40 GB |
| OS | Ubuntu 22.04 | Ubuntu 22.04/24.04 |

---

## System Packages

```bash
apt update && apt upgrade -y

# Core
apt install -y curl git build-essential python3 python3-pip

# Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

# PostgreSQL
apt install -y postgresql postgresql-contrib

# nginx + certbot
apt install -y nginx certbot python3-certbot-nginx

# ffmpeg (video/audio tools)
apt install -y ffmpeg

# LibreOffice headless (document converter)
apt install -y libreoffice-core libreoffice-writer libreoffice-calc libreoffice-impress

# poppler (PDF tools)
apt install -y poppler-utils

# yt-dlp (media downloader)
pip3 install yt-dlp

# PM2 (process manager)
npm install -g pm2

# Python AI tools
pip3 install faster-whisper demucs
```

---

## PostgreSQL Setup

```bash
# Start and enable PostgreSQL
systemctl enable postgresql
systemctl start postgresql

# Create database and user
sudo -u postgres psql <<EOF
CREATE USER lazywizard WITH PASSWORD 'YOUR_DB_PASSWORD';
CREATE DATABASE lazywizard OWNER lazywizard;
GRANT ALL PRIVILEGES ON DATABASE lazywizard TO lazywizard;
EOF
```

---

## App Installation

```bash
# Create app directory
mkdir -p /var/www/chat-web
cd /var/www/chat-web

# Clone from GitHub
git clone https://github.com/service0mailx/lazywizard.git .

# Install dependencies
npm install

# Create required directories
mkdir -p ytdlp output-jobs
chmod 700 ytdlp
chmod 755 output-jobs
```

---

## Environment Variables

Create `/var/www/chat-web/.env`:

```env
# ─── App ──────────────────────────────────────────────
NEXTAUTH_URL=https://yourdomain.com
NEXTAUTH_SECRET=your-random-64-char-secret-here

# ─── Database ─────────────────────────────────────────
DATABASE_URL=postgresql://lazywizard:YOUR_DB_PASSWORD@localhost:5432/lazywizard

# ─── Google OAuth ─────────────────────────────────────
# Get from: console.cloud.google.com → APIs & Services → Credentials
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX---your-secret
AUTH_GOOGLE_ID=your-client-id.apps.googleusercontent.com
AUTH_GOOGLE_SECRET=GOCSPX---your-secret

# ─── Stripe ───────────────────────────────────────────
# Get from: dashboard.stripe.com → Developers → API keys
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
# Price IDs from Stripe Dashboard → Products
STRIPE_PRICE_PRO=price_...
STRIPE_PRICE_LIFETIME=price_...

# ─── Email — Option A: Gmail SMTP ─────────────────────
EMAIL_PROVIDER=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS="your-app-password"        # 16-char Google App Password (no spaces)
EMAIL_FROM="LazyWizard <your@gmail.com>"

# ─── Email — Option B: Resend API ─────────────────────
# EMAIL_PROVIDER=resend
# RESEND_API_KEY=re_...

# ─── Optional ─────────────────────────────────────────
STARNEST_KID=                        # Internal API key if needed
```

> **Generate NEXTAUTH_SECRET:**
> ```bash
> openssl rand -base64 48
> ```

> **Gmail App Password:** Google Account → Security → 2-Step Verification → App passwords → generate for "Mail"

---

## Prisma / Database Schema

```bash
cd /var/www/chat-web

# Install Prisma globally for VPS (generates linux-musl binary)
npm install prisma@5.22.0 --save-dev

# Push schema to database (creates all tables)
npx prisma db push

# Generate Prisma client
npx prisma generate
```

**Database models:**

| Model | Purpose |
|-------|---------|
| `User` | Auth + plan (free/pro/lifetime) + admin flag |
| `Account` | OAuth provider links (Google, etc.) |
| `VerificationToken` | Email verification tokens (24h expiry) |
| `UsageLog` | Per-tool usage tracking (daily limits) |
| `SiteConfig` | Admin-configurable key/value settings |
| `StripeCustomer` | Stripe customer/subscription mapping |
| `Invoice` | Payment history |
| `Activity` | User activity feed |
| `ContactMessage` | Contact form submissions |
| `ConversionJob` | Video/document conversion job tracking |

---

## Building the App

> Build must happen on the **source machine** (not VPS), then the `.next/standalone` output is deployed.

```bash
# On your local/build machine:
cd /path/to/chat-web
npx next build --webpack    # --webpack required (Turbopack incompatible)
```

The `output: "standalone"` setting in `next.config.js` produces a self-contained server at `.next/standalone/server.js`.

---

## PM2 Process Manager

```bash
# On VPS — source .env so PM2 gets all variables
cd /var/www/chat-web
set -a && source .env && set +a

# Start the standalone server
pm2 start .next/standalone/server.js \
  --name aivault \
  --env production \
  -- \
  -e $(node -e "require('dotenv').config(); process.stdout.write(JSON.stringify(process.env))")

# Simpler start (env already sourced in shell):
pm2 start .next/standalone/server.js --name aivault

# Save PM2 config across reboots
pm2 save
pm2 startup    # follow the printed command to enable auto-start

# Useful commands
pm2 logs aivault         # live logs
pm2 restart aivault      # restart after deploy
pm2 restart aivault --update-env  # restart + reload new env vars
pm2 status               # process list
```

> **Important:** The standalone server does NOT auto-read `.env`. You must `source .env` **before** running PM2, or pass env vars explicitly. After adding new env vars: `set -a && source .env && set +a && pm2 restart aivault --update-env`

---

## Nginx Reverse Proxy

Create `/etc/nginx/sites-available/lazywizard`:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name yourdomain.com www.yourdomain.com;

    # SSL — managed by Certbot
    ssl_certificate     /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # Static files — served directly by nginx
    location /_next/static/ {
        alias /var/www/chat-web/.next/static/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location /public/ {
        alias /var/www/chat-web/public/;
    }

    # Increase upload limit for file conversion tools
    client_max_body_size 500M;

    # Proxy to Next.js
    location / {
        proxy_pass         http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade $http_upgrade;
        proxy_set_header   Connection 'upgrade';
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # Timeout for long conversion jobs
        proxy_read_timeout 600s;
        proxy_send_timeout 600s;
    }
}
```

```bash
ln -s /etc/nginx/sites-available/lazywizard /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx
```

**Fix permissions after every deploy:**
```bash
chmod -R 755 /var/www/chat-web/.next/static/ /var/www/chat-web/public/
chown -R www-data:www-data /var/www/chat-web/.next/static/ /var/www/chat-web/public/
```

---

## SSL with Let's Encrypt

```bash
# Point your domain's DNS A record to VPS IP first, then:
certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal (already scheduled by certbot, verify):
certbot renew --dry-run
```

---

## Stripe Configuration

### 1. Create Products & Prices

In [Stripe Dashboard](https://dashboard.stripe.com) → Products:

| Product | Type | Price |
|---------|------|-------|
| Pro Plan | Recurring (monthly) | e.g. $9.99/mo |
| Lifetime | One-time | e.g. $79.00 |

Copy the `price_xxx` IDs into `.env` as `STRIPE_PRICE_PRO` and `STRIPE_PRICE_LIFETIME`.

### 2. Webhook Endpoint

Dashboard → Developers → Webhooks → Add endpoint:

- **URL**: `https://yourdomain.com/api/stripe/webhook`
- **Events to listen to**:
  - `checkout.session.completed`
  - `customer.subscription.deleted`
  - `customer.subscription.updated`

Copy the signing secret (`whsec_...`) into `.env` as `STRIPE_WEBHOOK_SECRET`.

### 3. Checkout Flow

Users click "Upgrade" → `/api/stripe/checkout` creates a Stripe Checkout Session → webhook fires on payment → user plan updated in DB → plan change email sent.

---

## Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a project → APIs & Services → Credentials → Create OAuth 2.0 Client ID
3. Application type: **Web application**
4. Authorized JavaScript origins: `https://yourdomain.com`
5. Authorized redirect URIs: `https://yourdomain.com/api/auth/callback/google`
6. Copy Client ID and Client Secret to `.env` as both `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` AND `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET`

> **Note:** The client secret format is `GOCSPX---xxxxx` (three dashes). Copy exactly as shown.

---

## Email Setup (SMTP / Resend)

### Option A — Gmail SMTP (recommended for low volume)

1. Enable 2-Step Verification on your Google account
2. Go to: Google Account → Security → App passwords
3. Generate a password for "Mail" — you'll get a 16-character code
4. Set in `.env`:
   ```env
   EMAIL_PROVIDER=smtp
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your@gmail.com
   SMTP_PASS="abcd efgh ijkl mnop"   # quote the app password
   EMAIL_FROM="LazyWizard <your@gmail.com>"
   ```

### Option B — Resend API

1. Sign up at [resend.com](https://resend.com)
2. Verify your sending domain
3. Create an API key
4. Set in `.env`:
   ```env
   EMAIL_PROVIDER=resend
   RESEND_API_KEY=re_...
   ```

### Testing

After deploy, go to **Admin Panel** → **Email Settings** → **Send Test Email** to verify delivery.

---

## Admin Account Setup

```bash
# On VPS — promote a user to admin
sudo -u postgres psql lazywizard <<EOF
UPDATE "User" SET "isAdmin" = true WHERE email = 'admin@yourdomain.com';
EOF
```

Admin panel is at `/admin`. Features:
- User management (suspend, change plan, set custom limits)
- Site config (announcement banners, feature toggles, pricing display)
- Email settings (SMTP/Resend config, test email)
- Contact message inbox with reply capability

### Verify existing users' email (if migrating)

```bash
sudo -u postgres psql lazywizard <<EOF
UPDATE "User" SET "emailVerified" = NOW() WHERE "emailVerified" IS NULL;
EOF
```

---

## Feature Reference

| Feature | Route | Notes |
|---------|-------|-------|
| AI Chat | `/chat` | Requires AI API key (Claude/OpenAI) |
| Image Tools | `/image-tools` | Resize, compress, convert, watermark |
| Video Converter | `/video-converter` | ffmpeg required |
| Document Converter | `/document-converter` | LibreOffice required |
| Spotify Downloader | `/spotify` | yt-dlp required |
| Media Downloader | `/downloader` | yt-dlp required |
| Prompt Builder | `/prompt-builder` | No external deps |
| Dashboard | `/dashboard` | Usage stats, activity feed |
| Billing | `/billing` | Stripe required |
| Admin | `/admin` | Admin users only |

### Usage Limits (by plan)

| Plan | Daily Uses |
|------|-----------|
| Free | 5 per day |
| Pro | 50 per day |
| Lifetime | Unlimited |

Limits are enforced in `lib/usage.ts`. Admins can set custom per-user limits.

---

## Deploy Script Usage

```bash
# From your local machine (Termux or Linux):
cd /path/to/chat-web
bash scripts/deploy.sh
```

The script:
1. Builds Next.js (`npx next build --webpack`)
2. Packages `.next/standalone`, `.next/static`, `public/`, `prisma/schema.prisma`, Python scripts
3. Uploads to VPS via SCP
4. On VPS: extracts, fixes Prisma binary (android→linux), runs `prisma db push`, copies Prisma client, fixes permissions, installs LibreOffice/poppler if missing, restarts PM2

> Update `VPS`, `VPS_DIR`, and the SSH password in `scripts/deploy.sh` for your server.

---

## Troubleshooting

### Dashboard / login not working after deploy

```bash
# Check PM2 has all env vars
ssh root@YOUR_VPS "pm2 env aivault | grep AUTH"
# If missing: re-source and restart
ssh root@YOUR_VPS "cd /var/www/chat-web && set -a && source .env && set +a && pm2 restart aivault --update-env"
```

### CSS 403 / not loading

```bash
ssh root@YOUR_VPS "chmod -R 755 /var/www/chat-web/.next/static/ /var/www/chat-web/public/ && chown -R www-data:www-data /var/www/chat-web/.next/static/ /var/www/chat-web/public/"
```

### Google OAuth "invalid_client"

- Verify `GOOGLE_CLIENT_SECRET` has exactly three dashes: `GOCSPX---`
- Check both `GOOGLE_CLIENT_*` and `AUTH_GOOGLE_*` are set identically in `.env`
- Run `pm2 restart aivault --update-env` after `.env` changes

### Stripe webhook 400 errors

- Verify `STRIPE_WEBHOOK_SECRET` matches the signing secret from Stripe Dashboard
- Test with Stripe CLI: `stripe listen --forward-to https://yourdomain.com/api/stripe/webhook`

### Email not sending

1. Check Admin → Email Settings → Send Test Email
2. For Gmail: ensure App Password is generated (not account password)
3. Check PM2 logs: `pm2 logs aivault | grep -i email`

### Email verification redirect to `0.0.0.0:3000`

Ensure `NEXTAUTH_URL` is set to `https://yourdomain.com` (no trailing slash) in `.env` and PM2 env.

### Prisma "table not found" errors

```bash
ssh root@YOUR_VPS "cd /var/www/chat-web && /tmp/prisma-tools/node_modules/.bin/prisma db push --schema=prisma/schema.prisma"
```

### LibreOffice not found (document converter)

```bash
ssh root@YOUR_VPS "apt install -y libreoffice-core libreoffice-writer libreoffice-calc libreoffice-impress && soffice --version"
```

---

## Quick Reference — Important Paths (VPS)

| Path | Purpose |
|------|---------|
| `/var/www/chat-web/` | App root |
| `/var/www/chat-web/.env` | Environment variables |
| `/var/www/chat-web/.next/standalone/server.js` | Next.js server entry |
| `/var/www/chat-web/.next/static/` | Static assets (CSS/JS) |
| `/var/www/chat-web/public/` | Public files |
| `/var/www/chat-web/prisma/schema.prisma` | Database schema |
| `/var/www/chat-web/output-jobs/` | Temporary conversion output |
| `/var/www/chat-web/ytdlp/` | yt-dlp cookies (root only) |
| `/etc/nginx/sites-available/lazywizard` | nginx config |
| `/etc/letsencrypt/live/yourdomain.com/` | SSL certificates |

---

*Generated: 2026-05-22*
