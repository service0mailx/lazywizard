#!/bin/bash
set -e

echo "=== AI Vault PostgreSQL Migration Script ==="
echo

# Configuration
DB_NAME="aivault"
DB_USER="aivault"
DB_PASS="aivault_password"
SQLITE_DB="/var/www/chat-web/prisma/prod.db"

# Check if running as root or with sudo
if [ "$EUID" -ne 0 ]; then
  echo "⚠️  Please run as root or with sudo"
  exit 1
fi

# Install PostgreSQL if not present
if ! command -v psql &> /dev/null; then
  echo "📦 Installing PostgreSQL..."
  apt-get update -qq
  apt-get install -y postgresql postgresql-contrib
fi

# Start PostgreSQL service
service postgresql start || systemctl start postgresql

# Create database and user
echo "🗄️  Creating database and user..."
sudo -u postgres psql -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASS';" 2>/dev/null || echo "User already exists"
sudo -u postgres psql -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;" 2>/dev/null || echo "Database already exists"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"

# Update pg_hba.conf to allow local connections
echo "🔐 Configuring PostgreSQL authentication..."
PG_HBA=$(find /etc/postgresql -name pg_hba.conf | head -1)
if [ -f "$PG_HBA" ]; then
  # Allow local connections with md5
  sed -i 's/local\s\+all\s\+all\s\+peer/local   all             all                                     md5/' "$PG_HBA"
  sed -i 's/host\s\+all\s\+all\s\+127.0.0.1\/32\s\+ident/host    all             all             127.0.0.1\/32            md5/' "$PG_HBA"
  service postgresql restart || systemctl restart postgresql
fi

echo
echo "✅ PostgreSQL configured!"
echo
echo "Next steps:"
echo "1. Update .env with: DATABASE_URL=postgresql://$DB_USER:$DB_PASS@localhost:5432/$DB_NAME"
echo "2. Run: npx prisma db push"
echo "3. (Optional) Migrate data from SQLite using: npx prisma db seed or a custom script"
echo
