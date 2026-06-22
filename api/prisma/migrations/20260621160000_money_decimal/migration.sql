-- AlterTable
ALTER TABLE "entrada" ALTER COLUMN "valor" TYPE DECIMAL(15,2) USING round("valor"::numeric, 2);

-- AlterTable
ALTER TABLE "movimentacao" ALTER COLUMN "valor" TYPE DECIMAL(15,2) USING round("valor"::numeric, 2);

-- AlterTable
ALTER TABLE "compra_parcelada" ALTER COLUMN "valor_total" TYPE DECIMAL(15,2) USING round("valor_total"::numeric, 2);

-- AlterTable
ALTER TABLE "compra_parcelada" ALTER COLUMN "valor_parcela" TYPE DECIMAL(15,2) USING round("valor_parcela"::numeric, 2);
