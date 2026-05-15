import { PrismaClient as PostgresPrismaClient } from "@prisma/client";
import Database from "better-sqlite3";

const SQLITE_PATH = process.env.SQLITE_PATH || "/var/www/chat-web/prisma/prod.db";

// Map SQLite table names to Prisma client model names (camelCase)
const modelMap: Record<string, string> = {
  User: "user",
  Account: "account",
  Session: "session",
  VerificationToken: "verificationToken",
  SiteConfig: "siteConfig",
  UsageLog: "usageLog",
  StripeCustomer: "stripeCustomer",
  Invoice: "invoice",
  Activity: "activity",
};

function fixRow(table: string, row: any): any {
  const fixed = { ...row };

  // Convert boolean fields
  if ("isAdmin" in fixed) fixed.isAdmin = Boolean(fixed.isAdmin);
  if ("isSuspended" in fixed) fixed.isSuspended = Boolean(fixed.isSuspended);

  // Convert epoch ms timestamps to Date objects for PostgreSQL
  const dateFields = ["createdAt", "updatedAt", "emailVerified", "expires", "planExpiresAt", "resetTokenExpiry", "createdAt"];
  for (const field of dateFields) {
    if (field in fixed && fixed[field] !== null && fixed[field] !== undefined) {
      const val = Number(fixed[field]);
      if (!isNaN(val) && val > 100000000000) {
        fixed[field] = new Date(val);
      }
    }
  }

  // Handle SQLite auto-increment IDs that might be strings in SQLite but should be cuid/UUID
  // Prisma cuid fields are strings, so no conversion needed for IDs

  return fixed;
}

async function migrate() {
  const sqlite = new Database(SQLITE_PATH, { readonly: true });
  const pg = new PostgresPrismaClient();

  console.log("🚀 Starting data migration from SQLite to PostgreSQL...");

  // Helper to fetch all rows from SQLite
  function getAll(table: string) {
    try {
      return sqlite.prepare(`SELECT * FROM ${table}`).all();
    } catch (err: any) {
      if (err.message.includes("no such table")) {
        return [];
      }
      throw err;
    }
  }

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

    const modelName = modelMap[table];
    const model = (pg as any)[modelName];
    if (!model || typeof model.createMany !== "function") {
      console.warn(`⚠️  Prisma model not found for ${table} (${modelName}), skipping...`);
      continue;
    }

    const fixedRows = rows.map((r) => fixRow(table, r));

    // VerificationToken has compound unique key; createMany skipDuplicates doesn't work well
    if (table === "VerificationToken") {
      let migrated = 0;
      for (const row of fixedRows) {
        try {
          await model.create({ data: row });
          migrated++;
        } catch (err: any) {
          if (err.code === "P2002") {
            migrated++; // already exists
          } else {
            console.error(`❌ VerificationToken row failed: ${err.message}`);
          }
        }
      }
      console.log(`✅ ${table}: migrated ${migrated}/${rows.length} rows`);
      continue;
    }

    // Batch in chunks of 100 to avoid parameter limit issues
    const chunkSize = 100;
    let migrated = 0;
    for (let i = 0; i < fixedRows.length; i += chunkSize) {
      const chunk = fixedRows.slice(i, i + chunkSize);
      try {
        await model.createMany({
          data: chunk,
          skipDuplicates: true,
        });
        migrated += chunk.length;
      } catch (err: any) {
        console.error(`❌ ${table} chunk ${i}-${i + chunk.length}: ${err.message}`);
      }
    }

    console.log(`✅ ${table}: migrated ${migrated}/${rows.length} rows`);
  }

  sqlite.close();
  await pg.$disconnect();

  console.log("🎉 Migration complete!");
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
