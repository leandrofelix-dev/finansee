-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'CARD');

-- AlterTable
ALTER TABLE "Installment" ADD COLUMN "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'CARD';
ALTER TABLE "Installment" ADD COLUMN "paymentMethodDescription" TEXT;
ALTER TABLE "Installment" ALTER COLUMN "cardId" DROP NOT NULL;

-- DropForeignKey
ALTER TABLE "Installment" DROP CONSTRAINT "Installment_cardId_fkey";

-- AddForeignKey
ALTER TABLE "Installment" ADD CONSTRAINT "Installment_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE SET NULL ON UPDATE CASCADE;
