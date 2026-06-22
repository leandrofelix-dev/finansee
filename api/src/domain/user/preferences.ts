import { prisma } from "../../infrastructure/prisma/client.js";
import {
  formatPeriodLabel,
  getFinancialPeriodRange,
  getPeriodPaymentKey,
  type DateRange,
} from "../finance/financial-period.js";

export async function getUserFinancialPeriod(
  usuarioId: string,
  referenceDate = new Date()
): Promise<{ period: DateRange; startDay: number; label: string; paymentKey: { month: number; year: number } }> {
  const user = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    select: { financialPeriodStartDay: true },
  });
  const startDay = user?.financialPeriodStartDay ?? 1;
  const period = getFinancialPeriodRange(startDay, referenceDate);

  return {
    period,
    startDay,
    label: formatPeriodLabel(period),
    paymentKey: getPeriodPaymentKey(period),
  };
}

export async function updateUserFinancialPeriodStartDay(usuarioId: string, startDay: number) {
  if (!Number.isInteger(startDay) || startDay < 1 || startDay > 31) {
    throw new Error("financialPeriodStartDay must be between 1 and 31");
  }

  return prisma.usuario.update({
    where: { id: usuarioId },
    data: { financialPeriodStartDay: startDay },
    select: { id: true, financialPeriodStartDay: true },
  });
}
