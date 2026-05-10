#!/bin/bash
# Deploy AI Vault Freemium to VPS
# Run this script on the VPS as root

set -e

PROJECT_DIR="/var/www/chat-web"
BACKUP_DIR="/var/backups/chat-web-$(date +%Y%m%d-%H%M%S)"

echo "=== AI Vault Freemium Deployment ==="
echo ""

# 1. Backup existing install
echo "[1/8] Backing up existing install..."
if [ -d "$PROJECT_DIR" ]; then
  mkdir -p "$BACKUP_DIR"
  cp -r "$PROJECT_DIR" "$BACKUP_DIR/"
  echo "  Backed up to $BACKUP_DIR"
fi

# 2. Clone/pull latest code
echo "[2/8] Pulling latest code..."
if [ -d "$PROJECT_DIR/.git" ]; then
  cd "$PROJECT_DIR"
  git pull origin main
else
  git clone https://github.com/service0mailx/chatweb.git "$PROJECT_DIR"
  cd "$PROJECT_DIR"
fi

# 3. Install dependencies
echo "[3/8] Installing dependencies..."
cd "$PROJECT_DIR/chat-web"
npm install

# 4. Generate Prisma client
echo "[4/8] Generating Prisma client..."
npx prisma generate

# 5. Create/update database
echo "[5/8] Setting up database..."
if [ ! -f "prisma/prod.db" ]; then
  echo "  Creating new SQLite database..."
  # Using prisma db push to sync schema without migrations
  npx prisma db push --accept-data-loss
else
  echo "  Database exists. Running db push to sync schema..."
  npx prisma db push --accept-data-loss
fi

# 6. Create .env if missing
echo "[6/8] Checking environment..."
if [ ! -f ".env" ]; then
  cat > .env << 'EOF'
DATABASE_URL="file:./prisma/prod.db"
NEXTAUTH_URL="http://38.91.104.191:3000"
NEXTAUTH_SECRET="CHANGE_THIS_TO_A_RANDOM_32_CHAR_STRING"
EOF
  echo "  Created .env — PLEASE EDIT .env AND CHANGE NEXTAUTH_SECRET!"
else
  echo "  .env exists, skipping"
fi

# 7. Build
echo "[7/8] Building..."
npx next build --webpack

# 8. Restart PM2
echo "[8/8] Restarting PM2..."
pm2 restart aivault || pm2 start node --name aivault -- .next/standalone/server.js

# Optional: reload nginx
if systemctl is-active --quiet nginx; then
  systemctl reload nginx
fi

echo ""
echo "=== Deployment complete ==="
echo "Site: http://38.91.104.191"
echo "If this is a fresh install, edit .env and set a strong NEXTAUTH_SECRET, then restart:"
echo "  pm2 restart aivault"
