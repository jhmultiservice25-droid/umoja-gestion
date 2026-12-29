CREATE TYPE "BusinessType" AS ENUM ('RETAIL', 'RESTAURANT', 'MIXED');
CREATE TYPE "OrganizationModuleKey" AS ENUM (
  'CATALOG', 'INVENTORY', 'SALES', 'CASH', 'CUSTOMERS', 'SUPPLIERS',
  'PURCHASES', 'EXPENSES', 'REPORTS', 'TABLE_SERVICE', 'KITCHEN',
  'FISCAL_INVOICING'
);

ALTER TABLE "Organization"
ADD COLUMN "businessType" "BusinessType" NOT NULL DEFAULT 'RETAIL';

CREATE TABLE "OrganizationModule" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "key" "OrganizationModuleKey" NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "settings" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "OrganizationModule_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "OrganizationModule_organizationId_key_key"
ON "OrganizationModule"("organizationId", "key");
CREATE INDEX "OrganizationModule_organizationId_enabled_idx"
ON "OrganizationModule"("organizationId", "enabled");
ALTER TABLE "OrganizationModule"
ADD CONSTRAINT "OrganizationModule_organizationId_fkey"
FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
