-- AlterTable
ALTER TABLE "institution" ADD COLUMN     "type" "AccountType" NOT NULL DEFAULT 'BANK';

-- CreateIndex
CREATE INDEX "institution_type_idx" ON "institution"("type");
