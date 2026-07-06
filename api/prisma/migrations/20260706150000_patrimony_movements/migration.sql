-- CreateEnum
CREATE TYPE "TipoMovimentoPatrimonio" AS ENUM ('APORTE', 'RETIRADA', 'AJUSTE_INICIAL');

-- CreateTable
CREATE TABLE "movimento_patrimonial" (
    "id" TEXT NOT NULL,
    "escopo" "TipoPatrimonio" NOT NULL,
    "tipo" "TipoMovimentoPatrimonio" NOT NULL,
    "valor" DECIMAL(15,2) NOT NULL,
    "data" TIMESTAMP(3) NOT NULL,
    "descricao" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "posicao_patrimonial_id" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "movimento_patrimonial_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "movimento_patrimonial_usuario_id_escopo_data_idx" ON "movimento_patrimonial"("usuario_id", "escopo", "data");

-- AddForeignKey
ALTER TABLE "movimento_patrimonial" ADD CONSTRAINT "movimento_patrimonial_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimento_patrimonial" ADD CONSTRAINT "movimento_patrimonial_posicao_patrimonial_id_fkey" FOREIGN KEY ("posicao_patrimonial_id") REFERENCES "posicao_patrimonial"("id") ON DELETE SET NULL ON UPDATE CASCADE;
