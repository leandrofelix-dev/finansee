import type { InstallmentParcel } from "@/lib/installment-progress";
import { parseLocalDate } from "@/lib/form-dates";
import type { PaymentMethod } from "@/lib/payment-method";
import { chargeDateForInstallmentNumber, invoiceMonthYearForChargeDate } from "@finances/shared-types";

export type InstallmentTimelineItem = {
  id: string;
  descricao: string;
  valorTotal: number;
  quantidadeParcelas: number;
  parcelaInicial: number;
  valorParcela: number;
  dataInicio: string;
  formaPagamento: PaymentMethod;
  descricaoFormaPagamento?: string | null;
  cartaoId?: string | null;
  cartao?: { nome: string; cor: string; diaVencimento?: number; diaFechamento?: number } | null;
  categoriaId?: string;
  categoria: { id?: string; nome: string; cor: string; icone?: string | null };
  parcelas?: InstallmentParcel[];
};

export type InstallmentSpan = {
  id: string;
  descricao: string;
  formaPagamento: PaymentMethod;
  descricaoFormaPagamento?: string | null;
  cartao?: { nome: string; cor: string; diaVencimento?: number; diaFechamento?: number } | null;
  categoria: { nome: string; cor: string; icone?: string | null };
  valorTotal: number;
  valorParcela: number;
  parcelaInicial: number;
  quantidadeParcelas: number;
  firstMonth: Date;
  lastMonth: Date;
  remainingStart: Date;
};

export type YearBarRange = {
  colStart: number;
  colEnd: number;
};

export type YearBarLayout = {
  span: InstallmentSpan;
  visible: boolean;
  bar: YearBarRange;
  progressLabel: string;
};

export type TimelineMonthColumn = {
  index: number;
  month: number;
  year: number;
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
  if (installment.formaPagamento === "CARTAO" && installment.cartao?.diaVencimento) {
    return installment.cartao.diaVencimento;
  }
  return new Date(installment.dataInicio).getDate();
}

function monthDate(mes: number, ano: number) {
  return new Date(ano, mes - 1, 1);
}

function sortParcels(parcels: InstallmentParcel[]) {
  return [...parcels].sort((left, right) => left.numero - right.numero);
}

function synthesizeParcelMonths(installment: InstallmentTimelineItem) {
  const anchor = parseLocalDate(installment.dataInicio);
  if (!anchor) return [];

  return Array.from({ length: installment.quantidadeParcelas }, (_, index) => {
    const numero = index + 1;
    const chargeDate = chargeDateForInstallmentNumber(anchor, installment.parcelaInicial, numero);

    if (installment.formaPagamento === "CARTAO") {
      const closingDay = installment.cartao?.diaFechamento ?? 1;
      const billing = invoiceMonthYearForChargeDate(chargeDate, closingDay);
      return { mes: billing.month, ano: billing.year };
    }

    return { mes: chargeDate.getMonth() + 1, ano: chargeDate.getFullYear() };
  });
}

function resolveSpanMonths(installment: InstallmentTimelineItem) {
  const parcels = installment.parcelas ?? [];

  if (parcels.length > 0) {
    const sorted = sortParcels(parcels);
    return {
      firstMonth: monthDate(sorted[0].mes, sorted[0].ano),
      lastMonth: monthDate(sorted[sorted.length - 1].mes, sorted[sorted.length - 1].ano),
      remainingStart: (() => {
        const firstUnpaid = sorted.find((parcel) => !parcel.pago);
        const target = firstUnpaid ?? sorted[sorted.length - 1];
        return monthDate(target.mes, target.ano);
      })(),
    };
  }

  const synthesized = synthesizeParcelMonths(installment);
  if (synthesized.length > 0) {
    return {
      firstMonth: monthDate(synthesized[0].mes, synthesized[0].ano),
      lastMonth: monthDate(synthesized[synthesized.length - 1].mes, synthesized[synthesized.length - 1].ano),
      remainingStart: monthDate(synthesized[0].mes, synthesized[0].ano),
    };
  }

  const remainingStart = parseLocalDate(installment.dataInicio) ?? new Date(installment.dataInicio);
  const firstMonth = new Date(remainingStart);
  firstMonth.setMonth(firstMonth.getMonth() - (installment.parcelaInicial - 1));
  firstMonth.setDate(1);

  const lastMonth = new Date(remainingStart);
  lastMonth.setMonth(lastMonth.getMonth() + (installment.quantidadeParcelas - installment.parcelaInicial));
  lastMonth.setDate(1);

  return {
    firstMonth,
    lastMonth,
    remainingStart: new Date(remainingStart.getFullYear(), remainingStart.getMonth(), 1),
  };
}

export function getInstallmentSpan(installment: InstallmentTimelineItem): InstallmentSpan {
  const { firstMonth, lastMonth, remainingStart } = resolveSpanMonths(installment);

  return {
    id: installment.id,
    descricao: installment.descricao,
    formaPagamento: installment.formaPagamento,
    descricaoFormaPagamento: installment.descricaoFormaPagamento,
    cartao: installment.cartao ?? null,
    categoria: installment.categoria,
    valorTotal: installment.valorTotal,
    valorParcela: installment.valorParcela,
    parcelaInicial: installment.parcelaInicial,
    quantidadeParcelas: installment.quantidadeParcelas,
    firstMonth,
    lastMonth,
    remainingStart,
  };
}

export const TIMELINE_RANGE_PADDING_MONTHS = 6;

export function getTimelineRange(installments: InstallmentTimelineItem[], anchorYear: number) {
  if (installments.length === 0) {
    const now = new Date();
    const anchor = new Date(anchorYear, now.getMonth(), 1);
    return {
      startMonth: new Date(anchor.getFullYear(), anchor.getMonth() - TIMELINE_RANGE_PADDING_MONTHS, 1),
      endMonth: new Date(anchor.getFullYear(), anchor.getMonth() + TIMELINE_RANGE_PADDING_MONTHS, 1),
    };
  }

  let startIndex = Number.POSITIVE_INFINITY;
  let endIndex = Number.NEGATIVE_INFINITY;

  for (const installment of installments) {
    const span = getInstallmentSpan(installment);
    startIndex = Math.min(startIndex, monthIndex(span.firstMonth));
    endIndex = Math.max(endIndex, monthIndex(span.lastMonth));
  }

  const firstMonth = new Date(Math.floor(startIndex / 12), startIndex % 12, 1);
  const lastMonth = new Date(Math.floor(endIndex / 12), endIndex % 12, 1);

  return {
    startMonth: new Date(
      firstMonth.getFullYear(),
      firstMonth.getMonth() - TIMELINE_RANGE_PADDING_MONTHS,
      1
    ),
    endMonth: new Date(lastMonth.getFullYear(), lastMonth.getMonth() + TIMELINE_RANGE_PADDING_MONTHS, 1),
  };
}

/** @deprecated Use getTimelineRange */
export function getTimelineEndMonth(installments: InstallmentTimelineItem[], startYear: number) {
  return getTimelineRange(installments, startYear).endMonth;
}

export function getTimelineMonths(startMonth: Date, endMonth: Date): TimelineMonthColumn[] {
  const start = new Date(startMonth.getFullYear(), startMonth.getMonth(), 1);
  const end = new Date(endMonth.getFullYear(), endMonth.getMonth(), 1);
  const now = new Date();
  const spansMultipleYears = start.getFullYear() !== end.getFullYear();
  const showYearLabels = spansMultipleYears || start.getMonth() !== 0 || end.getMonth() !== 11;
  const months: TimelineMonthColumn[] = [];
  const cursor = new Date(start);

  while (cursor <= end) {
    const year = cursor.getFullYear();
    const calendarMonth = cursor.getMonth();
    const index = months.length;

    months.push({
      index,
      month: calendarMonth + 1,
      year,
      label: showYearLabels
        ? `${MONTH_LABELS[calendarMonth]}/${String(year).slice(-2)}`
        : MONTH_LABELS[calendarMonth],
      fullName: showYearLabels
        ? `${MONTH_NAMES[calendarMonth]} ${year}`
        : MONTH_NAMES[calendarMonth],
      isCurrent: year === now.getFullYear() && calendarMonth === now.getMonth(),
    });

    cursor.setMonth(cursor.getMonth() + 1);
  }

  return months;
}

/** @deprecated Use getTimelineMonths(startMonth, endMonth) */
export function getYearMonths(year: number): TimelineMonthColumn[] {
  return getTimelineMonths(new Date(year, 0, 1), new Date(year, 11, 1));
}

function countPaidParcels(parcels: InstallmentParcel[]) {
  return parcels.filter((parcel) => parcel.pago).length;
}

export function layoutInstallmentInTimeline(
  span: InstallmentSpan,
  months: TimelineMonthColumn[],
  parcels: InstallmentParcel[] = []
): YearBarLayout {
  if (months.length === 0) {
    return {
      span,
      visible: false,
      bar: { colStart: 1, colEnd: 1 },
      progressLabel: `${span.parcelaInicial}/${span.quantidadeParcelas}`,
    };
  }

  const rangeStart = monthIndex(new Date(months[0].year, months[0].month - 1, 1));
  const rangeEnd = monthIndex(new Date(months[months.length - 1].year, months[months.length - 1].month - 1, 1));
  const firstIndex = monthIndex(span.firstMonth);
  const lastIndex = monthIndex(span.lastMonth);

  if (lastIndex < rangeStart || firstIndex > rangeEnd) {
    return {
      span,
      visible: false,
      bar: { colStart: 1, colEnd: 1 },
      progressLabel: `${span.parcelaInicial}/${span.quantidadeParcelas}`,
    };
  }

  const visibleStart = Math.max(rangeStart, firstIndex);
  const visibleEnd = Math.min(rangeEnd, lastIndex);
  const paidCount =
    parcels.length > 0 ? countPaidParcels(parcels) : Math.max(0, span.parcelaInicial - 1);

  return {
    span,
    visible: true,
    bar: {
      colStart: visibleStart - rangeStart + 1,
      colEnd: visibleEnd - rangeStart + 2,
    },
    progressLabel: `${paidCount}/${span.quantidadeParcelas} pagas`,
  };
}

export function layoutInstallmentInYear(
  span: InstallmentSpan,
  year: number,
  parcels: InstallmentParcel[] = []
): YearBarLayout {
  return layoutInstallmentInTimeline(
    span,
    getTimelineMonths(new Date(year, 0, 1), new Date(year, 11, 1)),
    parcels
  );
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
        total += installment.valorParcela;
      }
    }
  }

  return total;
}

export function activeInstallmentsInTimeline(
  installments: InstallmentTimelineItem[],
  startMonth: Date,
  endMonth: Date
) {
  const months = getTimelineMonths(startMonth, endMonth);

  return installments.filter(
    (installment) =>
      layoutInstallmentInTimeline(getInstallmentSpan(installment), months, installment.parcelas ?? []).visible
  ).length;
}

/** @deprecated Use activeInstallmentsInTimeline with start/end months */
export function activeInstallmentsInTimelineForYear(
  installments: InstallmentTimelineItem[],
  startYear: number,
  endMonth: Date
) {
  return activeInstallmentsInTimeline(installments, new Date(startYear, 0, 1), endMonth);
}

/** @deprecated Use activeInstallmentsInTimeline */
export function activeInstallmentsInYear(installments: InstallmentTimelineItem[], year: number) {
  const months = getTimelineMonths(new Date(year, 0, 1), new Date(year, 11, 1));

  return installments.filter(
    (installment) =>
      layoutInstallmentInTimeline(getInstallmentSpan(installment), months, installment.parcelas ?? []).visible
  ).length;
}

export function formatMonthYearShort(date: Date) {
  return `${MONTH_LABELS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatTimelineRangeLabel(startMonth: Date, endMonth: Date) {
  const startYear = startMonth.getFullYear();
  const endYear = endMonth.getFullYear();

  if (
    startYear === endYear &&
    startMonth.getMonth() === 0 &&
    endMonth.getMonth() === 11
  ) {
    return String(startYear);
  }

  if (startYear === endYear) {
    return `${MONTH_NAMES[startMonth.getMonth()]} – ${MONTH_NAMES[endMonth.getMonth()]} ${startYear}`;
  }

  return `${MONTH_NAMES[startMonth.getMonth()]} ${startYear} – ${MONTH_NAMES[endMonth.getMonth()]} ${endYear}`;
}
