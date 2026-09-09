/**
 * Live UI previews for /perfil preferences.
 *
 * Source of truth (must stay in lockstep):
 * - Period: `api/src/domain/finance/financial-period.ts` (`getFinancialPeriodRange`, `formatPeriodLabel`)
 * - Reserve target: `api/src/domain/user/preferences.ts` (`computeEmergencyReserveTarget` targetAmount,
 *   given `essentialFixed` already computed server-side)
 *
 * Covered by `frontend/tests/financial-period-preview.test.ts` with the same fixtures as the API period tests.
 */

export type FinancialPeriodRange = {
  start: Date;
  end: Date;
};

function clampDay(year: number, month: number, day: number) {
  return Math.min(day, new Date(year, month + 1, 0).getDate());
}

/** Mirrors api/src/domain/finance/financial-period.ts `getFinancialPeriodRange`. */
export function getFinancialPeriodRange(startDay: number, referenceDate = new Date()): FinancialPeriodRange {
  const normalizedStartDay = Math.min(31, Math.max(1, startDay));
  const ref = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());

  let startYear = ref.getFullYear();
  let startMonth = ref.getMonth();
  let clamped = clampDay(startYear, startMonth, normalizedStartDay);
  let start = new Date(startYear, startMonth, clamped, 0, 0, 0, 0);

  if (ref < start) {
    if (startMonth === 0) {
      startYear -= 1;
      startMonth = 11;
    } else {
      startMonth -= 1;
    }
    clamped = clampDay(startYear, startMonth, normalizedStartDay);
    start = new Date(startYear, startMonth, clamped, 0, 0, 0, 0);
  }

  let nextYear = start.getFullYear();
  let nextMonth = start.getMonth() + 1;
  if (nextMonth > 11) {
    nextMonth = 0;
    nextYear += 1;
  }
  const nextClamped = clampDay(nextYear, nextMonth, normalizedStartDay);
  const nextStart = new Date(nextYear, nextMonth, nextClamped, 0, 0, 0, 0);
  const end = new Date(nextStart.getTime() - 1);

  return { start, end };
}

/** Mirrors api/src/domain/finance/financial-period.ts `formatPeriodLabel`. */
export function formatPeriodLabel(period: FinancialPeriodRange) {
  const formatter = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });
  return `${formatter.format(period.start)} – ${formatter.format(period.end)}`;
}

export function weekdayInitialForCalendarDay(referenceDate: Date, dayOfMonth: number) {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const clamped = clampDay(year, month, dayOfMonth);
  const date = new Date(year, month, clamped);
  return new Intl.DateTimeFormat("pt-BR", { weekday: "narrow" }).format(date);
}

/** @deprecated Prefer `weekdayInitialForCalendarDay` for stable strip labels. */
export const weekdayInitialForPeriodDay = weekdayInitialForCalendarDay;

/**
 * Mirrors `computeEmergencyReserveTarget(...).targetAmount` when the monthly living-cost
 * base is already known (dashboard `metaReservaFixosEssenciais`: fixos + faturas + parcelas + dívidas).
 */
export function computeReserveTargetPreview(essentialFixed: number, months: number, marginPercent: number) {
  const monthlyBaseline = Math.max(0, essentialFixed) * (1 + Math.max(0, marginPercent) / 100);
  return Math.max(0, monthlyBaseline * months);
}
