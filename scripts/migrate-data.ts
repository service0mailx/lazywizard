import { PrismaClient as PostgresPrismaClient } from "@prisma/client";
import Database from "better-sqlite3";

const SQLITE_PATH = process.env.SQLITE_PATH || "/var/www/chat-web/prisma/prod.db";

async function migrate() {
  const sqlite = new Database(SQLITE_PATH, { readonly: true });
  const pg = new PostgresPrismaClient();

  console.log("🚀 Starting data migration from SQLite to PostgreSQL...");

  // Helper to fetch all rows from SQLite
  function getAll(table: string) {
    return sqlite.prepare(`SELECT * FROM ${table}`).all();
  }

  // Migrate tables in order respecting foreign keys
  const tables = [
    "User",
    "Account",
    "Session",
    "VerificationToken",
    "SiteConfig",
    "UsageLog",
    "StripeCustomer",
    "Invoice",
    "Activity",
  ];

  for (const table of tables) {
    const rows = getAll(table);
    if (rows.length === 0) {
      console.log(`⏭️  ${table}: no rows to migrate`);
      continue;
    }

    console.log(`📥 ${table}: migrating ${rows.length} rows...`);

    // Cast to any to allow dynamic table access
    const model = (pg as any)[table.toLowerCase()];
    if (!model || typeof model.createMany !== "function") {
      console.warn(`⚠️  Prisma model not found for ${table}, skipping...`);
      continue;
    }

    try {
      await model.createMany({
        data: rows,
        skipDuplicates: true,
      });
      console.log(`✅ ${table}: migrated ${rows.length} rows`);
    } catch (err: any) {
      console.error(`❌ ${table}: failed — ${err.message}`);
    }
  }

  sqlite.close();
  await pg.$disconnect();

  console.log("🎉 Migration complete!");
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
