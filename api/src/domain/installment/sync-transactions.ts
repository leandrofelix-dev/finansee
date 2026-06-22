import type { FormaPagamento } from "@prisma/client";
import { prisma } from "../../infrastructure/prisma/client.js";
import { moneyAmount, toMoneyDecimal } from "../money.js";

export type DinheiroCompraParceladaTransactionInput = {
  usuarioId: string;
  compraParceladaId: string;
  descricao: string;
  parcelaInicial: number;
  quantidadeParcelas: number;
  valorParcela: Parameters<typeof moneyAmount>[0];
  dataInicio: Date;
  categoriaId: string;
};

export function shouldCreateDinheiroTransaction(formaPagamento: FormaPagamento | string) {
  return formaPagamento === "DINHEIRO";
}

export function buildDinheiroTransactionPayload(input: DinheiroCompraParceladaTransactionInput) {
  return {
    usuarioId: input.usuarioId,
    compraParceladaId: input.compraParceladaId,
    descricao: `${input.descricao} (Parcela ${input.parcelaInicial}/${input.quantidadeParcelas})`,
    valor: toMoneyDecimal(moneyAmount(input.valorParcela)),
    tipo: "SAIDA" as const,
    data: input.dataInicio,
    categoriaId: input.categoriaId,
    cartaoId: null as string | null,
  };
}

export async function syncCompraParceladaTransaction(
  formaPagamento: FormaPagamento | string,
  input: DinheiroCompraParceladaTransactionInput
) {
  if (shouldCreateDinheiroTransaction(formaPagamento)) {
    const payload = buildDinheiroTransactionPayload(input);
    const existing = await prisma.movimentacao.findFirst({
      where: { compraParceladaId: input.compraParceladaId, usuarioId: input.usuarioId },
    });

    if (existing) {
      await prisma.movimentacao.update({
        where: { id: existing.id },
        data: payload,
      });
      return;
    }

    await prisma.movimentacao.create({ data: payload });
    return;
  }

  await prisma.movimentacao.deleteMany({
    where: { compraParceladaId: input.compraParceladaId, usuarioId: input.usuarioId },
  });
}
