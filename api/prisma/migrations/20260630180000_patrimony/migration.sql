-- CreateEnum
CREATE TYPE "TipoPatrimonio" AS ENUM ('RESERVA_EMERGENCIA', 'OUTRO_INVESTIMENTO');

-- CreateTable
CREATE TABLE "posicao_patrimonial" (
    "id" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "valor" DOUBLE PRECISION NOT NULL,
    "tipo" "TipoPatrimonio" NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "posicao_patrimonial_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "posicao_patrimonial_usuario_id_tipo_idx" ON "posicao_patrimonial"("usuario_id", "tipo");

-- AddForeignKey
ALTER TABLE "posicao_patrimonial" ADD CONSTRAINT "posicao_patrimonial_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
