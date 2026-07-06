export type DateRange = {
  start: Date;
  end: Date;
};

export function clampDay(year: number, month: number, day: number) {
  return Math.min(day, new Date(year, month + 1, 0).getDate());
}

export function getFinancialPeriodRange(startDay: number, referenceDate: Date): DateRange {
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

export function getPeriodPaymentKey(period: DateRange) {
  return {
    month: period.start.getMonth() + 1,
    year: period.start.getFullYear(),
  };
}

export function formatPeriodLabel(period: DateRange) {
  const formatter = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });
  return `${formatter.format(period.start)} – ${formatter.format(period.end)}`;
}

export function isInRange(date: Date, range: DateRange) {
  return date >= range.start && date <= range.end;
}

export function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Normalizes instants that represent date-only values stored at UTC midnight. */
export function calendarDateFromInstant(date: Date) {
  if (
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMilliseconds() === 0
  ) {
    return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  }

  return startOfDay(date);
}

/** Compares calendar days for period membership (ignores UTC offset on date-only values). */
export function isCalendarDateInPeriod(date: Date, period: DateRange) {
  const day = calendarDateFromInstant(date);
  return day >= startOfDay(period.start) && day <= startOfDay(period.end);
}

export function isCalendarDateOnOrBefore(date: Date, boundary: Date) {
  return calendarDateFromInstant(date) <= startOfDay(boundary);
}

/** @deprecated Use isCalendarDateOnOrBefore */
export const calendarDateOnOrBefore = isCalendarDateOnOrBefore;

/** Clamps the real clock to the viewed financial period for snapshot calculations. */
export function todayForPeriodView(period: DateRange, realToday = new Date()) {
  const day = startOfDay(realToday);
  if (day < period.start) {
    return startOfDay(period.start);
  }
  if (day > period.end) {
    return startOfDay(period.end);
  }
  return day;
}

export function getMonthRange(date: Date): DateRange {
  return {
    start: new Date(date.getFullYear(), date.getMonth(), 1),
    end: new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999),
  };
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/** Inclusive calendar days between period.start and period.end. */
export function countDaysInPeriod(period: DateRange) {
  const start = startOfDay(period.start);
  const end = startOfDay(period.end);
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / MS_PER_DAY) + 1);
}
