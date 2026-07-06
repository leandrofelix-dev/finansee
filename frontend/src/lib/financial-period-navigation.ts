import { parsePeriodBoundaryDate, toDateInputValue } from "@/lib/form-dates";

export function referenceDateInsidePeriod(periodStartIso: string, monthOffset = 0) {
  const start = parsePeriodBoundaryDate(periodStartIso);
  if (!start) {
    return undefined;
  }

  const target = new Date(start.getFullYear(), start.getMonth() + monthOffset, start.getDate() + 1);
  return toDateInputValue(target);
}

export function dashboardReferenceDateForOffset(
  periodOffset: number,
  anchorPeriodStart?: string | null
) {
  if (periodOffset === 0 || !anchorPeriodStart) {
    return undefined;
  }

  return referenceDateInsidePeriod(anchorPeriodStart, periodOffset);
}
