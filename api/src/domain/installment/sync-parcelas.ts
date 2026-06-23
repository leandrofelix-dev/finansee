import { prisma } from "../../infrastructure/prisma/client.js";
import { recalculateInvoicesForMonths } from "../invoice/recalculate.js";
import {
  buildParcelaRows,
  type InstallmentForParcelaRows,
  uniqueInvoicePeriods,
} from "./parcela-rows.js";

type StoredParcela = {
  numero: number;
  pago: boolean;
  pagoEm: Date | null;
};

type InstallmentForSync = InstallmentForParcelaRows & {
  id: string;
  usuarioId: string;
  pagamentos?: Array<{ numeroParcela: number; pago: boolean; pagoEm: Date | null }>;
  parcelas?: StoredParcela[];
};

function resolveCashPaidStatus(
  numero: number,
  existing: StoredParcela | undefined,
  pagamentos: InstallmentForSync["pagamentos"]
) {
  const payment = pagamentos?.find((item) => item.numeroParcela === numero);
  if (payment) {
    return { pago: payment.pago, pagoEm: payment.pago ? payment.pagoEm ?? new Date() : null };
  }
  if (existing) {
    return { pago: existing.pago, pagoEm: existing.pagoEm };
  }
  return { pago: false, pagoEm: null as Date | null };
}

export async function syncParcelasForInstallment(installment: InstallmentForSync) {
  // RN-092: rebuild parcel rows and invoice links on every card installment write.
  const rows = buildParcelaRows(installment);
  const existingByNumero = new Map(
    (installment.parcelas ?? []).map((parcela) => [parcela.numero, parcela])
  );

  let invoiceByPeriod = new Map<string, string>();

  if (installment.formaPagamento === "CARTAO" && installment.cartaoId) {
    const periods = uniqueInvoicePeriods(rows);
    const card = installment.cartao ?? (await prisma.cartao.findUnique({ where: { id: installment.cartaoId } }));
    if (!card) {
      throw new Error("Card not found for installment");
    }

    const { invoiceIdsByPeriod } = await recalculateInvoicesForMonths({
      usuarioId: installment.usuarioId,
      cartaoId: installment.cartaoId,
      diaFechamento: card.diaFechamento,
      periods,
    });

    invoiceByPeriod = invoiceIdsByPeriod;
  }

  for (const row of rows) {
    const existing = existingByNumero.get(row.numero);
    const paidStatus =
      installment.formaPagamento === "DINHEIRO"
        ? resolveCashPaidStatus(row.numero, existing, installment.pagamentos)
        : { pago: existing?.pago ?? false, pagoEm: existing?.pagoEm ?? null };

    const faturaCartaoId =
      installment.formaPagamento === "CARTAO" && installment.cartaoId
        ? (invoiceByPeriod.get(`${row.ano}-${row.mes}`) ?? null)
        : null;

    await prisma.parcela.upsert({
      where: {
        compraParceladaId_numero: {
          compraParceladaId: installment.id,
          numero: row.numero,
        },
      },
      create: {
        compraParceladaId: installment.id,
        numero: row.numero,
        valor: row.valor,
        dataCobranca: row.dataCobranca,
        faturaCartaoId,
        pago: paidStatus.pago,
        pagoEm: paidStatus.pagoEm,
      },
      update: {
        valor: row.valor,
        dataCobranca: row.dataCobranca,
        faturaCartaoId,
        ...(installment.formaPagamento === "DINHEIRO"
          ? { pago: paidStatus.pago, pagoEm: paidStatus.pagoEm }
          : {}),
      },
    });
  }

  await prisma.parcela.deleteMany({
    where: {
      compraParceladaId: installment.id,
      numero: { gt: installment.quantidadeParcelas },
    },
  });

  if (installment.formaPagamento === "CARTAO" && installment.cartaoId) {
    const invoiceIds = [...invoiceByPeriod.values()];
    const invoices =
      invoiceIds.length > 0
        ? await prisma.faturaCartao.findMany({
            where: { id: { in: invoiceIds } },
            select: { id: true, status: true },
          })
        : [];
    const paidInvoiceIds = new Set(
      invoices.filter((invoice) => invoice.status === "PAGA").map((invoice) => invoice.id)
    );

    for (const row of rows) {
      const faturaCartaoId = invoiceByPeriod.get(`${row.ano}-${row.mes}`) ?? null;
      const pago = faturaCartaoId ? paidInvoiceIds.has(faturaCartaoId) : false;
      const existing = existingByNumero.get(row.numero);
      await prisma.parcela.updateMany({
        where: { compraParceladaId: installment.id, numero: row.numero },
        data: {
          pago,
          pagoEm: pago ? (existing?.pagoEm ?? new Date()) : null,
        },
      });
    }
  }
}

export async function syncParcelasForCard(userId: string, cartaoId: string) {
  const installments = await prisma.compraParcelada.findMany({
    where: { usuarioId: userId, cartaoId, formaPagamento: "CARTAO" },
    include: { cartao: true, categoria: true, pagamentos: true, parcelas: true },
  });

  for (const installment of installments) {
    await syncParcelasForInstallment(installment);
  }
}
