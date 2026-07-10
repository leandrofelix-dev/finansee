-- CreateTable
CREATE TABLE "inscricao_push" (
    "id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "user_agent" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "inscricao_push_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "inscricao_push_endpoint_key" ON "inscricao_push"("endpoint");

-- CreateIndex
CREATE INDEX "inscricao_push_usuario_id_idx" ON "inscricao_push"("usuario_id");

-- AddForeignKey
ALTER TABLE "inscricao_push" ADD CONSTRAINT "inscricao_push_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
