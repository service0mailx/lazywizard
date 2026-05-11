-- Add isSuspended to User
ALTER TABLE "User" ADD COLUMN "isSuspended" BOOLEAN NOT NULL DEFAULT false;

-- Create SiteConfig table
CREATE TABLE "SiteConfig" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

-- Create unique index on key
CREATE UNIQUE INDEX "SiteConfig_key_key" ON "SiteConfig"("key");