-- AlterTable User
ALTER TABLE "user" ADD COLUMN "financialPeriodStartDay" INTEGER NOT NULL DEFAULT 1;

-- AlterTable FixedExpense
ALTER TABLE "FixedExpense" ADD COLUMN "isEmergencyReserve" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable CardInvoice
ALTER TABLE "CardInvoice" ADD COLUMN "expectedAmount" DOUBLE PRECISION;
ALTER TABLE "CardInvoice" ADD COLUMN "realAmountOverridden" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "CardInvoice" ADD COLUMN "expectedAmountUpdatedAt" TIMESTAMP(3);
