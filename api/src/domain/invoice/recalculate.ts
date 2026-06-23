import { prisma } from "../../infrastructure/prisma/client.js";
import { computeInvoiceExpectedAmount } from "../invoice/index.js";

type RecalculateOptions = {
  usuarioId: string;
  from?: Date;
  to?: Date;
  cartaoId?: string;
};

type RecalculateMonthsOptions = {
  usuarioId: string;
  cartaoId: string;
  diaFechamento: number;
  periods: Array<{ mes: number; ano: number }>;
};

function monthYearIterator(from: Date, to: Date) {
  const points: Array<{ mes: number; ano: number }> = [];
  const cursor = new Date(from.getFullYear(), from.getMonth(), 1);
  const end = new Date(to.getFullYear(), to.getMonth(), 1);

  while (cursor <= end) {
    points.push({ mes: cursor.getMonth() + 1, ano: cursor.getFullYear() });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return points;
}

export async function recalculateInvoicesForMonths(options: RecalculateMonthsOptions) {
  const installments = await prisma.compraParcelada.findMany({
    where: {
      usuarioId: options.usuarioId,
      formaPagamento: "CARTAO",
      cartaoId: options.cartaoId,
    },
  });

  const invoiceIdsByPeriod = new Map<string, string>();

  for (const { mes, ano } of options.periods) {
    const expectedAmount = computeInvoiceExpectedAmount(
      options.cartaoId,
      mes,
      ano,
      options.diaFechamento,
      installments
    );

    const existing = await prisma.faturaCartao.findUnique({
      where: { cartaoId_mes_ano: { cartaoId: options.cartaoId, mes, ano } },
    });

    if (existing?.valorRealManual) {
      if (existing.valorEsperado !== expectedAmount) {
        await prisma.faturaCartao.update({
          where: { id: existing.id },
          data: {
            valorEsperado: expectedAmount,
            valorEsperadoAtualizadoEm: new Date(),
          },
        });
      }
      invoiceIdsByPeriod.set(`${ano}-${mes}`, existing.id);
      continue;
    }

    const invoice = await prisma.faturaCartao.upsert({
      where: { cartaoId_mes_ano: { cartaoId: options.cartaoId, mes, ano } },
      create: {
        cartaoId: options.cartaoId,
        usuarioId: options.usuarioId,
        mes,
        ano,
        valorEsperado: expectedAmount,
        valorReal: expectedAmount,
        valorRealManual: false,
        valorEsperadoAtualizadoEm: new Date(),
        status: "ABERTA",
      },
      update: {
        valorEsperado: expectedAmount,
        valorEsperadoAtualizadoEm: new Date(),
        valorReal: expectedAmount,
      },
    });

    invoiceIdsByPeriod.set(`${ano}-${mes}`, invoice.id);
  }

  return { invoiceIdsByPeriod };
}

export async function recalculateInvoicesExpected(options: RecalculateOptions) {
  const now = new Date();
  const from = options.from ?? new Date(now.getFullYear(), now.getMonth() - 12, 1);
  const to = options.to ?? new Date(now.getFullYear(), now.getMonth() + 12, 1);

  const [cards, installments] = await Promise.all([
    prisma.cartao.findMany({
      where: { usuarioId: options.usuarioId, ...(options.cartaoId ? { id: options.cartaoId } : {}) },
    }),
    prisma.compraParcelada.findMany({
      where: {
        usuarioId: options.usuarioId,
        formaPagamento: "CARTAO",
        ...(options.cartaoId ? { cartaoId: options.cartaoId } : {}),
      },
    }),
  ]);

  const periods = monthYearIterator(from, to);
  const updated: string[] = [];

  for (const card of cards) {
    for (const { mes, ano } of periods) {
      const expectedAmount = computeInvoiceExpectedAmount(
        card.id,
        mes,
        ano,
        card.diaFechamento,
        installments
      );
      const existing = await prisma.faturaCartao.findUnique({
        where: { cartaoId_mes_ano: { cartaoId: card.id, mes, ano } },
      });

      if (existing?.valorRealManual) {
        if (existing.valorEsperado !== expectedAmount) {
          await prisma.faturaCartao.update({
            where: { id: existing.id },
            data: {
              valorEsperado: expectedAmount,
              valorEsperadoAtualizadoEm: new Date(),
            },
          });
          updated.push(existing.id);
        }
        continue;
      }

      const invoice = await prisma.faturaCartao.upsert({
        where: { cartaoId_mes_ano: { cartaoId: card.id, mes, ano } },
        create: {
          cartaoId: card.id,
          usuarioId: options.usuarioId,
          mes,
          ano,
          valorEsperado: expectedAmount,
          valorReal: expectedAmount,
          valorRealManual: false,
          valorEsperadoAtualizadoEm: new Date(),
          status: "ABERTA",
        },
        update: {
          valorEsperado: expectedAmount,
          valorEsperadoAtualizadoEm: new Date(),
          valorReal: expectedAmount,
        },
      });
      updated.push(invoice.id);
    }
  }

  return { count: updated.length, invoiceIds: updated };
}

export async function recalculateInvoicesForInstallmentChange(
  usuarioId: string,
  cartaoId: string | null,
  previousCartaoId?: string | null
) {
  const cardIds = [...new Set([cartaoId, previousCartaoId].filter(Boolean))] as string[];
  if (!cardIds.length) {
    return { count: 0, invoiceIds: [] as string[] };
  }

  let totalCount = 0;
  const invoiceIds: string[] = [];
  for (const id of cardIds) {
    const result = await recalculateInvoicesExpected({ usuarioId, cartaoId: id });
    totalCount += result.count;
    invoiceIds.push(...result.invoiceIds);
  }
  return { count: totalCount, invoiceIds };
}
