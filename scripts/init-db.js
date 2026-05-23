const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const dbPath = path.join(__dirname, "..", "prisma", "prod.db");
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  // User table
  db.run(`
    CREATE TABLE IF NOT EXISTS "User" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "name" TEXT,
      "email" TEXT NOT NULL,
      "emailVerified" DATETIME,
      "image" TEXT,
      "passwordHash" TEXT,
      "plan" TEXT NOT NULL DEFAULT 'free',
      "isAdmin" BOOLEAN NOT NULL DEFAULT false,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email")`);

  // Account table
  db.run(`
    CREATE TABLE IF NOT EXISTS "Account" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "type" TEXT NOT NULL,
      "provider" TEXT NOT NULL,
      "providerAccountId" TEXT NOT NULL,
      "refresh_token" TEXT,
      "access_token" TEXT,
      "expires_at" INTEGER,
      "token_type" TEXT,
      "scope" TEXT,
      "id_token" TEXT,
      "session_state" TEXT,
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `);

  db.run(`CREATE UNIQUE INDEX IF NOT EXISTS "Account_provider_providerAccountId_key" ON "Account"("provider", "providerAccountId")`);

  // Session table
  db.run(`
    CREATE TABLE IF NOT EXISTS "Session" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "sessionToken" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "expires" DATETIME NOT NULL,
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `);

  db.run(`CREATE UNIQUE INDEX IF NOT EXISTS "Session_sessionToken_key" ON "Session"("sessionToken")`);

  // VerificationToken table
  db.run(`
    CREATE TABLE IF NOT EXISTS "VerificationToken" (
      "identifier" TEXT NOT NULL,
      "token" TEXT NOT NULL,
      "expires" DATETIME NOT NULL
    )
  `);

  db.run(`CREATE UNIQUE INDEX IF NOT EXISTS "VerificationToken_token_key" ON "VerificationToken"("token")`);
  db.run(`CREATE UNIQUE INDEX IF NOT EXISTS "VerificationToken_identifier_token_key" ON "VerificationToken"("identifier", "token")`);

  // UsageLog table
  db.run(`
    CREATE TABLE IF NOT EXISTS "UsageLog" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "userId" TEXT,
      "guestIp" TEXT,
      "guestSessionId" TEXT,
      "tool" TEXT NOT NULL,
      "date" TEXT NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
    )
  `);

  db.run(`CREATE INDEX IF NOT EXISTS "UsageLog_userId_date_idx" ON "UsageLog"("userId", "date")`);
  db.run(`CREATE INDEX IF NOT EXISTS "UsageLog_guestSessionId_date_idx" ON "UsageLog"("guestSessionId", "date")`);
  db.run(`CREATE INDEX IF NOT EXISTS "UsageLog_guestIp_date_idx" ON "UsageLog"("guestIp", "date")`);

  console.log("Database initialized successfully");
});

db.close();
