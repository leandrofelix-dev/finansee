import { parsePeriodBoundaryDate } from "@/lib/form-dates";

export function getFinancialPeriodPaymentKey(period?: { inicio: string } | null) {
  if (period?.inicio) {
    const start = parsePeriodBoundaryDate(period.inicio);
    if (start) {
      return { mes: start.getMonth() + 1, ano: start.getFullYear() };
    }
  }

  const now = new Date();
  return { mes: now.getMonth() + 1, ano: now.getFullYear() };
}
