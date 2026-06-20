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

export function getMonthRange(date: Date): DateRange {
  return {
    start: new Date(date.getFullYear(), date.getMonth(), 1),
    end: new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999),
  };
}
