-- CreateEnum
CREATE TYPE "TipoNotificacao" AS ENUM ('PAGAMENTO', 'RECEBIMENTO');

-- CreateEnum
CREATE TYPE "MomentoNotificacao" AS ENUM ('ANTECIPADO', 'NO_DIA');

-- CreateTable
CREATE TABLE "notificacao" (
    "id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "tipo" "TipoNotificacao" NOT NULL,
    "momento" "MomentoNotificacao" NOT NULL,
    "titulo" TEXT NOT NULL,
    "mensagem" TEXT NOT NULL,
    "recurso_tipo" TEXT NOT NULL,
    "recurso_id" TEXT NOT NULL,
    "data_referencia" TIMESTAMP(3) NOT NULL,
    "valor" DECIMAL(15,2),
    "href" TEXT,
    "lida" BOOLEAN NOT NULL DEFAULT false,
    "lida_em" TIMESTAMP(3),
    "dispensada" BOOLEAN NOT NULL DEFAULT false,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notificacao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notificacao_usuario_id_lida_dispensada_idx" ON "notificacao"("usuario_id", "lida", "dispensada");

-- CreateIndex
CREATE UNIQUE INDEX "notificacao_usuario_id_tipo_momento_recurso_tipo_recurso_id_data_referencia_key" ON "notificacao"("usuario_id", "tipo", "momento", "recurso_tipo", "recurso_id", "data_referencia");

-- AddForeignKey
ALTER TABLE "notificacao" ADD CONSTRAINT "notificacao_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
