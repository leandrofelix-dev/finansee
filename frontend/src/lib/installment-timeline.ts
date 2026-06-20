import type { InstallmentParcel } from "@/lib/installment-progress";
import type { PaymentMethod } from "@/lib/payment-method";

export type InstallmentTimelineItem = {
  id: string;
  description: string;
  totalAmount: number;
  totalInstallments: number;
  currentInstallment: number;
  amountPerInstallment: number;
  startDate: string;
  paymentMethod: PaymentMethod;
  paymentMethodDescription?: string | null;
  cardId?: string | null;
  card?: { name: string; color: string; dueDay?: number } | null;
  category: { name: string; color: string };
  parcels?: InstallmentParcel[];
};

export type InstallmentSpan = {
  id: string;
  description: string;
  paymentMethod: PaymentMethod;
  paymentMethodDescription?: string | null;
  card?: { name: string; color: string; dueDay?: number } | null;
  category: { name: string; color: string };
  totalAmount: number;
  amountPerInstallment: number;
  currentInstallment: number;
  totalInstallments: number;
  firstMonth: Date;
  lastMonth: Date;
  remainingStart: Date;
};

export type YearBarSegment = {
  colStart: number;
  colEnd: number;
  kind: "paid" | "remaining";
};

export type YearBarLayout = {
  span: InstallmentSpan;
  visible: boolean;
  segments: YearBarSegment[];
  progressLabel: string;
};

export type TimelineMonthColumn = {
  index: number;
  label: string;
  fullName: string;
  isCurrent: boolean;
};

export const MONTH_LABELS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
] as const;

export const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

function monthIndex(date: Date) {
  return date.getFullYear() * 12 + date.getMonth();
}

export function installmentDueDay(installment: InstallmentTimelineItem) {
  if (installment.paymentMethod === "CARD" && installment.card?.dueDay) {
    return installment.card.dueDay;
  }
  return new Date(installment.startDate).getDate();
}

export function getInstallmentSpan(installment: InstallmentTimelineItem): InstallmentSpan {
  const remainingStart = new Date(installment.startDate);
  const firstMonth = new Date(remainingStart);
  firstMonth.setMonth(firstMonth.getMonth() - (installment.currentInstallment - 1));
  firstMonth.setDate(1);

  const lastMonth = new Date(remainingStart);
  lastMonth.setMonth(lastMonth.getMonth() + (installment.totalInstallments - installment.currentInstallment));
  lastMonth.setDate(1);

  return {
    id: installment.id,
    description: installment.description,
    paymentMethod: installment.paymentMethod,
    paymentMethodDescription: installment.paymentMethodDescription,
    card: installment.card ?? null,
    category: installment.category,
    totalAmount: installment.totalAmount,
    amountPerInstallment: installment.amountPerInstallment,
    currentInstallment: installment.currentInstallment,
    totalInstallments: installment.totalInstallments,
    firstMonth,
    lastMonth,
    remainingStart: new Date(remainingStart.getFullYear(), remainingStart.getMonth(), 1),
  };
}

function clampMonthToYear(date: Date, year: number) {
  const index = monthIndex(date);
  const yearStart = monthIndex(new Date(year, 0, 1));
  const yearEnd = monthIndex(new Date(year, 11, 1));
  return Math.min(yearEnd, Math.max(yearStart, index));
}

export function getYearMonths(year: number): TimelineMonthColumn[] {
  const now = new Date();
  return MONTH_LABELS.map((label, index) => ({
    index,
    label,
    fullName: MONTH_NAMES[index],
    isCurrent: year === now.getFullYear() && index === now.getMonth(),
  }));
}

function parcelMonthIndex(parcel: InstallmentParcel) {
  return parcel.year * 12 + (parcel.month - 1);
}

function findParcelForMonthIndex(parcels: InstallmentParcel[], index: number) {
  return parcels.find((parcel) => parcelMonthIndex(parcel) === index);
}

function buildSegmentsFromParcels(
  parcels: InstallmentParcel[],
  visibleStart: number,
  visibleEnd: number,
  year: number
) {
  const yearStart = monthIndex(new Date(year, 0, 1));
  const segments: YearBarSegment[] = [];
  let currentKind: YearBarSegment["kind"] | null = null;
  let segmentStart = visibleStart;

  for (let index = visibleStart; index <= visibleEnd; index += 1) {
    const parcel = findParcelForMonthIndex(parcels, index);
    const kind: YearBarSegment["kind"] = parcel?.isPaid ? "paid" : "remaining";

    if (currentKind !== kind) {
      if (currentKind !== null && segmentStart <= index - 1) {
        segments.push({
          colStart: segmentStart - yearStart + 1,
          colEnd: index - yearStart + 1,
          kind: currentKind,
        });
      }
      currentKind = kind;
      segmentStart = index;
    }
  }

  if (currentKind !== null && segmentStart <= visibleEnd) {
    segments.push({
      colStart: segmentStart - yearStart + 1,
      colEnd: visibleEnd - yearStart + 2,
      kind: currentKind,
    });
  }

  return segments;
}

export function layoutInstallmentInYear(
  span: InstallmentSpan,
  year: number,
  parcels: InstallmentParcel[] = []
): YearBarLayout {
  const yearStart = monthIndex(new Date(year, 0, 1));
  const yearEnd = monthIndex(new Date(year, 11, 1));
  const firstIndex = monthIndex(span.firstMonth);
  const lastIndex = monthIndex(span.lastMonth);
  const remainingIndex = monthIndex(span.remainingStart);

  if (lastIndex < yearStart || firstIndex > yearEnd) {
    return {
      span,
      visible: false,
      segments: [],
      progressLabel: `${span.currentInstallment}/${span.totalInstallments}`,
    };
  }

  const visibleStart = clampMonthToYear(span.firstMonth, year);
  const visibleEnd = clampMonthToYear(span.lastMonth, year);

  if (parcels.length > 0) {
    const paidCount = parcels.filter((parcel) => parcel.isPaid).length;
    const remainingCount = parcels.length - paidCount;

    return {
      span,
      visible: true,
      segments: buildSegmentsFromParcels(parcels, visibleStart, visibleEnd, year),
      progressLabel: `${paidCount} pagas · ${remainingCount} restantes`,
    };
  }

  const paidEnd = Math.min(visibleEnd, remainingIndex - 1);
  const segments: YearBarSegment[] = [];

  if (paidEnd >= visibleStart) {
    segments.push({
      colStart: visibleStart - yearStart + 1,
      colEnd: paidEnd - yearStart + 2,
      kind: "paid",
    });
  }

  const remainingStart = Math.max(visibleStart, remainingIndex);
  if (remainingStart <= visibleEnd) {
    segments.push({
      colStart: remainingStart - yearStart + 1,
      colEnd: visibleEnd - yearStart + 2,
      kind: "remaining",
    });
  }

  const paidCount = Math.max(0, span.currentInstallment - 1);
  const remainingCount = span.totalInstallments - paidCount;

  return {
    span,
    visible: true,
    segments,
    progressLabel: `${paidCount} pagas · ${remainingCount} restantes`,
  };
}

export function monthlyCommitmentInYear(installments: InstallmentTimelineItem[], year: number) {
  let total = 0;

  for (let month = 0; month < 12; month += 1) {
    const monthIndexValue = monthIndex(new Date(year, month, 1));

    for (const installment of installments) {
      const span = getInstallmentSpan(installment);
      const firstIndex = monthIndex(span.firstMonth);
      const lastIndex = monthIndex(span.lastMonth);

      if (monthIndexValue >= firstIndex && monthIndexValue <= lastIndex) {
        total += installment.amountPerInstallment;
      }
    }
  }

  return total;
}

export function activeInstallmentsInYear(installments: InstallmentTimelineItem[], year: number) {
  return installments.filter(
    (installment) =>
      layoutInstallmentInYear(getInstallmentSpan(installment), year, installment.parcels ?? []).visible
  ).length;
}

export function formatMonthYearShort(date: Date) {
  return `${MONTH_LABELS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatMonthYearLong(year: number, month: number) {
  return `${MONTH_NAMES[month]} ${year}`;
}
