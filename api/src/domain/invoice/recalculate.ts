import { prisma } from "../../infrastructure/prisma/client.js";
import { computeInvoiceExpectedAmount } from "../invoice/index.js";

type RecalculateOptions = {
  userId: string;
  from?: Date;
  to?: Date;
  cardId?: string;
};

function monthYearIterator(from: Date, to: Date) {
  const points: Array<{ month: number; year: number }> = [];
  const cursor = new Date(from.getFullYear(), from.getMonth(), 1);
  const end = new Date(to.getFullYear(), to.getMonth(), 1);

  while (cursor <= end) {
    points.push({ month: cursor.getMonth() + 1, year: cursor.getFullYear() });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return points;
}

export async function recalculateInvoicesExpected(options: RecalculateOptions) {
  const now = new Date();
  const from = options.from ?? new Date(now.getFullYear(), now.getMonth() - 12, 1);
  const to = options.to ?? new Date(now.getFullYear(), now.getMonth() + 12, 1);

  const [cards, installments] = await Promise.all([
    prisma.card.findMany({
      where: { userId: options.userId, ...(options.cardId ? { id: options.cardId } : {}) },
    }),
    prisma.installment.findMany({
      where: {
        userId: options.userId,
        paymentMethod: "CARD",
        ...(options.cardId ? { cardId: options.cardId } : {}),
      },
    }),
  ]);

  const periods = monthYearIterator(from, to);
  const updated: string[] = [];

  for (const card of cards) {
    for (const { month, year } of periods) {
      const expectedAmount = computeInvoiceExpectedAmount(
        card.id,
        month,
        year,
        card.closingDay,
        installments
      );
      const existing = await prisma.cardInvoice.findUnique({
        where: { cardId_month_year: { cardId: card.id, month, year } },
      });

      if (existing?.realAmountOverridden) {
        if (existing.expectedAmount !== expectedAmount) {
          await prisma.cardInvoice.update({
            where: { id: existing.id },
            data: {
              expectedAmount,
              expectedAmountUpdatedAt: new Date(),
            },
          });
          updated.push(existing.id);
        }
        continue;
      }

      const invoice = await prisma.cardInvoice.upsert({
        where: { cardId_month_year: { cardId: card.id, month, year } },
        create: {
          cardId: card.id,
          userId: options.userId,
          month,
          year,
          expectedAmount,
          realAmount: expectedAmount,
          realAmountOverridden: false,
          expectedAmountUpdatedAt: new Date(),
          status: "ABERTA",
        },
        update: {
          expectedAmount,
          expectedAmountUpdatedAt: new Date(),
          realAmount: expectedAmount,
        },
      });
      updated.push(invoice.id);
    }
  }

  return { count: updated.length, invoiceIds: updated };
}

export async function recalculateInvoicesForInstallmentChange(userId: string, cardId: string | null) {
  if (!cardId) return { count: 0, invoiceIds: [] as string[] };
  return recalculateInvoicesExpected({ userId, cardId });
}
