-- AlterEnum
ALTER TYPE "Channel" ADD VALUE 'cash';

-- AlterEnum
ALTER TYPE "PaymentProviderKind" ADD VALUE 'manual';

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "amountPaid" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Plan" ADD COLUMN     "allowInstallments" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "note" TEXT,
ADD COLUMN     "receiptToken" TEXT,
ADD COLUMN     "recordedBy" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_receiptToken_key" ON "Transaction"("receiptToken");


-- Reprise des données : les échéances déjà payées l'ont été en totalité,
-- et chaque paiement réussi existant reçoit un jeton de reçu
UPDATE "Invoice" SET "amountPaid" = "amount" WHERE "status" = 'PAID';
UPDATE "Transaction" SET "receiptToken" = replace(gen_random_uuid()::text, '-', '') WHERE "status" = 'SUCCESS';
