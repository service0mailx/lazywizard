#!/usr/bin/env bash
set -e

VPS="root@38.91.104.191"
VPS_DIR="/var/www/chat-web"
ARCHIVE="$HOME/deploy-patch.tar.gz"

echo "==> Building..."
npx next build --webpack

echo "==> Packaging..."
tar -czf "$ARCHIVE" .next/standalone .next/static public scripts/transcribe.py scripts/vocal_remover.py prisma/schema.prisma

echo "==> Uploading..."
sshpass -p '7OxfV3O;t@E4f1' scp -o StrictHostKeyChecking=no "$ARCHIVE" "$VPS:$VPS_DIR/"

echo "==> Deploying on VPS..."
sshpass -p '7OxfV3O;t@E4f1' ssh -o StrictHostKeyChecking=no "$VPS" "
  set -e
  cd $VPS_DIR

  tar -xzf deploy-patch.tar.gz

  # Flatten if Termux nested the standalone path (skip node_modules to avoid merge conflict)
  if [ -d .next/standalone/Apktool-termux ]; then
    SRC='.next/standalone/Apktool-termux/Chat-API/chat-web'
    # Remove existing .next dir first — cp -r into an existing dir creates a nested copy
    rm -rf .next/standalone/.next
    cp -r \$SRC/.next .next/standalone/.next
    cp \$SRC/package.json .next/standalone/package.json 2>/dev/null || true
    cp \$SRC/server.js .next/standalone/server.js 2>/dev/null || true
    rm -rf .next/standalone/Apktool-termux
  fi

  # Copy static into standalone
  cp -r .next/static .next/standalone/.next/static
  cp -r public .next/standalone/public

  # Regenerate Prisma client for debian-openssl-3.0.x (Termux builds android binary)
  if [ ! -f /tmp/prisma-tools/node_modules/.bin/prisma ]; then
    npm install prisma@5.22.0 --save-dev --prefix /tmp/prisma-tools --silent
  fi
  /tmp/prisma-tools/node_modules/.bin/prisma generate --schema=$VPS_DIR/prisma/schema.prisma
  /tmp/prisma-tools/node_modules/.bin/prisma db push --schema=$VPS_DIR/prisma/schema.prisma --accept-data-loss
  cp -r $VPS_DIR/node_modules/.prisma/client $VPS_DIR/.next/standalone/node_modules/.prisma/
  cp -r $VPS_DIR/node_modules/@prisma/client $VPS_DIR/.next/standalone/node_modules/@prisma/

  # Ensure ytdlp cookie directory exists (root-only)
  mkdir -p $VPS_DIR/ytdlp
  chmod 700 $VPS_DIR/ytdlp

  # Ensure persistent output-jobs directory exists (for converter cross-device downloads)
  mkdir -p $VPS_DIR/output-jobs
  chmod 755 $VPS_DIR/output-jobs

  # Fix permissions so nginx (www-data) can read static assets
  chmod -R 755 .next/static/ public/
  chown -R www-data:www-data .next/static/ public/

  # Clear Next.js cache
  rm -rf .next/cache 2>/dev/null || true

  # Install LibreOffice if not present (needed for document-converter)
  if ! command -v soffice &>/dev/null; then
    apt-get update -qq && apt-get install -y -qq libreoffice-core libreoffice-calc libreoffice-writer libreoffice-impress
  fi
  # Install poppler-utils if not present (needed for PDF→TXT extraction)
  if ! command -v pdftotext &>/dev/null; then
    apt-get install -y -qq poppler-utils
  fi

  # Install faster-whisper if not present (needed for Facebook/direct transcription)
  python3 -c 'import faster_whisper' 2>/dev/null || pip3 install faster-whisper --quiet

  # Install demucs if not present (needed for vocal remover)
  python3 -c 'import demucs' 2>/dev/null || pip3 install demucs --quiet

  # Ensure scripts are executable (extracted from archive)
  chmod +x $VPS_DIR/scripts/transcribe.py 2>/dev/null || true
  chmod +x $VPS_DIR/scripts/vocal_remover.py 2>/dev/null || true

  pm2 restart aivault
  echo 'DEPLOY OK'
"

echo "==> Verifying..."
sleep 3
sshpass -p '7OxfV3O;t@E4f1' ssh -o StrictHostKeyChecking=no "$VPS" "
  curl -sk -o /dev/null -w 'site:        %{http_code}\n' https://localhost/
  curl -sk -o /dev/null -w 'css:         %{http_code}\n' https://localhost/_next/static/css/\$(ls $VPS_DIR/.next/static/css/ | head -1)
  curl -s http://localhost:3000/api/activity -H 'x-guest-session-id: test-123' | grep -o '\"activities\":\[\]' || echo 'activity check failed'
  echo '--- API routes ---'
  ls $VPS_DIR/.next/standalone/.next/server/app/api/ | grep -E '^(image|image-tools|spotify|downloader|transcript|chat)$' || true
"
