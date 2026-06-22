-- CreateTable
CREATE TABLE "pagamento_divida" (
    "id" TEXT NOT NULL,
    "divida_id" TEXT NOT NULL,
    "mes" INTEGER NOT NULL,
    "ano" INTEGER NOT NULL,
    "pago" BOOLEAN NOT NULL DEFAULT false,
    "pago_em" TIMESTAMP(3),
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pagamento_divida_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pagamento_divida_mes_ano_idx" ON "pagamento_divida"("mes", "ano");

-- CreateIndex
CREATE UNIQUE INDEX "pagamento_divida_divida_id_mes_ano_key" ON "pagamento_divida"("divida_id", "mes", "ano");

-- AddForeignKey
ALTER TABLE "pagamento_divida" ADD CONSTRAINT "pagamento_divida_divida_id_fkey" FOREIGN KEY ("divida_id") REFERENCES "divida"("id") ON DELETE CASCADE ON UPDATE CASCADE;
