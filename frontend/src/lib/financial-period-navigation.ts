import { getFinancialPeriodRange } from "@/lib/financial-period-preview";
import {
  parsePeriodBoundaryDate,
  toDateInputValue,
  toMonthInputValue,
} from "@/lib/form-dates";

const PERIOD_MONTH = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/;
const PIN_KEY = "finansee.dashboard.pinned-period";

function periodMonthDate(month: string, lastDay: boolean, offset = 0) {
  if (!PERIOD_MONTH.test(month)) return undefined;
  const [year, monthNumber] = month.split("-").map(Number);
  const index = monthNumber - 1 + offset;
  return lastDay ? new Date(year, index + 1, 0) : new Date(year, index, 1);
}

export function financialPeriodMonth(periodStart: string) {
  const date = parsePeriodBoundaryDate(periodStart);
  return date ? toMonthInputValue(date) : undefined;
}

export function shiftFinancialPeriodMonth(month: string, offset: number) {
  const date = periodMonthDate(month, false, offset);
  if (!date) return undefined;
  const shifted = toMonthInputValue(date);
  return PERIOD_MONTH.test(shifted) ? shifted : undefined;
}

export function currentFinancialPeriodMonth(startDay: number, now = new Date()) {
  const today = parsePeriodBoundaryDate(now.toISOString());
  return toMonthInputValue(getFinancialPeriodRange(startDay, today).start);
}

/** The last day selects the cycle starting this month even for start days 29–31. */
export function dashboardReferenceDateForMonth(month?: string | null) {
  const date = month ? periodMonthDate(month, true) : undefined;
  return date ? toDateInputValue(date) : undefined;
}

function pinKey(userId: string) {
  return `${PIN_KEY}:${userId}`;
}

export function readPinnedFinancialPeriod(userId?: string) {
  if (!userId) return null;
  try {
    const month = window.localStorage.getItem(pinKey(userId));
    return month && PERIOD_MONTH.test(month) ? month : null;
  } catch {
    return null;
  }
}

export function writePinnedFinancialPeriod(userId: string, month: string | null) {
  if (month !== null && !PERIOD_MONTH.test(month)) return false;
  try {
    if (month === null) window.localStorage.removeItem(pinKey(userId));
    else window.localStorage.setItem(pinKey(userId), month);
    return true;
  } catch {
    return false;
  }
}
