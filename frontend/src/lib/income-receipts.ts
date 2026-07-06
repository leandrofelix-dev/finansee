import { moneyAmount } from "@/lib/money";
import { parsePeriodBoundaryDate } from "@/lib/form-dates";
import { hrefForTab } from "@/lib/navigation";

export type IncomeReceiptRecord = {
  valor?: number;
  recorrente: boolean;
  tipoRecorrencia?: string | null;
  diaRecorrencia?: number | null;
  mesRecorrencia?: number | null;
  quantidadeRecorrencias?: number | null;
  data: string | Date;
  dataFim?: string | Date | null;
};

export type IncomeInstallment = {
  number: number;
  date: Date;
  amount: number;
  isPaid: boolean;
};

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function calendarDateOnOrBefore(date: Date, end: Date) {
  return startOfDay(date) <= startOfDay(end);
}

function parseDate(value: string | Date) {
  if (value instanceof Date) {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate(), 12, 0, 0, 0);
  }

  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

function clampDay(year: number, monthIndex: number, day: number) {
  return Math.min(day, new Date(year, monthIndex + 1, 0).getDate());
}

function occurrenceDate(start: Date, type: string, index: number) {
  const occurrenceIndex = Math.max(0, index - 1);
  const result = new Date(start);

  if (type === "SEMANAL" || type === "WEEKLY") {
    result.setDate(result.getDate() + occurrenceIndex * 7);
    return startOfDay(result);
  }

  if (type === "QUINZENAL" || type === "BIWEEKLY") {
    result.setDate(result.getDate() + occurrenceIndex * 14);
    return startOfDay(result);
  }

  if (type === "ANUAL" || type === "YEARLY") {
    result.setFullYear(result.getFullYear() + occurrenceIndex);
    return startOfDay(result);
  }

  const targetMonth = result.getMonth() + occurrenceIndex;
  const year = result.getFullYear() + Math.floor(targetMonth / 12);
  const monthIndex = targetMonth % 12;
  return startOfDay(new Date(year, monthIndex, clampDay(year, monthIndex, start.getDate()), 12, 0, 0, 0));
}

function addOccurrences(start: Date, type: string, count: number) {
  return occurrenceDate(start, type, count);
}

export function incomeIsInstallmentPlan(income: IncomeReceiptRecord) {
  return Boolean(income.recorrente && income.quantidadeRecorrencias && income.quantidadeRecorrencias > 0);
}

export function incomeInstallmentParcelAmount(income: IncomeReceiptRecord) {
  return moneyAmount(income.valor);
}

export function incomeInstallmentPlanTotal(income: IncomeReceiptRecord) {
  const parcelAmount = incomeInstallmentParcelAmount(income);

  if (!incomeIsInstallmentPlan(income)) {
    return parcelAmount;
  }

  return parcelAmount * moneyAmount(income.quantidadeRecorrencias);
}

export function buildIncomeInstallments(income: IncomeReceiptRecord, referenceDate = new Date()) {
  const count = income.quantidadeRecorrencias ?? 0;
  if (!incomeIsInstallmentPlan(income) || count <= 0) {
    return [] as IncomeInstallment[];
  }

  const today = startOfDay(referenceDate);
  const start = startOfDay(parseDate(income.data));
  const type = income.tipoRecorrencia ?? "MENSAL";
  const amount = incomeInstallmentParcelAmount(income);

  return Array.from({ length: count }, (_, index) => {
    const number = index + 1;
    const date = occurrenceDate(start, type, number);
    return {
      number,
      date,
      amount,
      isPaid: date.getTime() < today.getTime(),
    };
  });
}

export function incomeInstallmentRemainingTotal(income: IncomeReceiptRecord, referenceDate = new Date()) {
  return buildIncomeInstallments(income, referenceDate)
    .filter((installment) => !installment.isPaid)
    .reduce((total, installment) => total + installment.amount, 0);
}

export function incomeIsFullyPaid(income: IncomeReceiptRecord, referenceDate = new Date()) {
  if (incomeIsInstallmentPlan(income)) {
    const installments = buildIncomeInstallments(income, referenceDate);
    return installments.length > 0 && installments.every((installment) => installment.isPaid);
  }

  return !incomeHasUpcomingReceipt(income, referenceDate);
}

export function incomeLastReceiptDate(income: IncomeReceiptRecord) {
  const start = startOfDay(parseDate(income.data));

  if (!income.recorrente) {
    return start;
  }

  if (income.dataFim) {
    return startOfDay(parseDate(income.dataFim));
  }

  if (income.quantidadeRecorrencias && income.quantidadeRecorrencias > 0) {
    return startOfDay(addOccurrences(start, income.tipoRecorrencia ?? "MENSAL", income.quantidadeRecorrencias));
  }

  return new Date(8640000000000000);
}

export function incomeHasUpcomingReceipt(income: IncomeReceiptRecord, referenceDate = new Date()) {
  const today = startOfDay(referenceDate);
  return incomeLastReceiptDate(income).getTime() >= today.getTime();
}

export type MonthRange = {
  start: Date;
  end: Date;
};

export type DateRange = {
  start: Date;
  end: Date;
};

export type PeriodIncomeKind = "recorrente" | "parcelada" | "isolada";

export type PeriodIncomeReceipt = {
  description: string;
  date: Date;
  amount: number;
  kind: PeriodIncomeKind;
  detailLabel?: string;
  resourceId: string;
  href: string;
};

export const PERIOD_INCOME_KIND_LABEL: Record<PeriodIncomeKind, string> = {
  recorrente: "Recorrente",
  parcelada: "Projeto parcelado",
  isolada: "Entrada única",
};

export const PERIOD_INCOME_SECTION_ORDER: PeriodIncomeKind[] = ["recorrente", "parcelada", "isolada"];

export const PERIOD_INCOME_SECTION_TITLE: Record<PeriodIncomeKind, string> = {
  recorrente: "Recorrentes",
  parcelada: "Projetos parcelados",
  isolada: "Entradas isoladas",
};

export type PeriodIncomeSection = {
  kind: PeriodIncomeKind;
  title: string;
  receipts: PeriodIncomeReceipt[];
  total: number;
};

export function groupPeriodIncomeReceipts(receipts: PeriodIncomeReceipt[]): PeriodIncomeSection[] {
  return PERIOD_INCOME_SECTION_ORDER.map((kind) => {
    const items = receipts.filter((receipt) => receipt.kind === kind);
    return {
      kind,
      title: PERIOD_INCOME_SECTION_TITLE[kind],
      receipts: items,
      total: items.reduce((sum, receipt) => sum + receipt.amount, 0),
    };
  }).filter((section) => section.receipts.length > 0);
}

export function getMonthRange(date: Date): MonthRange {
  return {
    start: new Date(date.getFullYear(), date.getMonth(), 1),
    end: new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999),
  };
}

function isInMonth(date: Date, month: MonthRange) {
  const day = startOfDay(date);
  return day >= month.start && day <= month.end;
}

function isInRange(date: Date, range: DateRange) {
  const day = startOfDay(date);
  return day >= startOfDay(range.start) && day <= startOfDay(range.end);
}

export function periodRangeFromAdvice(periodo?: { inicio: string; fim: string } | null): DateRange | null {
  if (!periodo?.inicio || !periodo?.fim) {
    return null;
  }

  const start = parsePeriodBoundaryDate(periodo.inicio);
  const end = parsePeriodBoundaryDate(periodo.fim);
  if (!start || !end) {
    return null;
  }

  return {
    start: startOfDay(start),
    end: new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59, 999),
  };
}

function normalizedRecurrenceType(record: IncomeReceiptRecord, fallback = "MENSAL") {
  return record.tipoRecorrencia && record.tipoRecorrencia !== "NENHUMA"
    ? record.tipoRecorrencia
    : fallback;
}

const INCOME_RECURRENCE_LABEL: Record<string, string> = {
  SEMANAL: "Semanal",
  WEEKLY: "Semanal",
  QUINZENAL: "Quinzenal",
  BIWEEKLY: "Quinzenal",
  MENSAL: "Mensal",
  MONTHLY: "Mensal",
  ANUAL: "Anual",
  YEARLY: "Anual",
};

function incomeRecurrenceLabel(record: IncomeReceiptRecord) {
  const type = normalizedRecurrenceType(record);
  return INCOME_RECURRENCE_LABEL[type] ?? "Recorrente";
}

function recurringDateForMonth(year: number, monthIndex: number, day: number) {
  return new Date(year, monthIndex, clampDay(year, monthIndex, day), 12, 0, 0, 0);
}

function recurringOccurrenceDatesForMonth(record: IncomeReceiptRecord, month: MonthRange, fallback = "MENSAL") {
  const type = normalizedRecurrenceType(record, fallback);
  const startDate = startOfDay(parseDate(record.data));

  if (type === "SEMANAL" || type === "WEEKLY") {
    const weekday = record.diaRecorrencia ?? startDate.getDay();
    const dates: Date[] = [];
    for (let cursor = new Date(month.start); cursor <= month.end; cursor.setDate(cursor.getDate() + 1)) {
      const day = startOfDay(cursor);
      if (day >= startDate && day.getDay() === weekday) {
        dates.push(new Date(day));
      }
    }
    return dates;
  }

  if (type === "QUINZENAL" || type === "BIWEEKLY") {
    const baseDay = record.diaRecorrencia ?? startDate.getDate();
    const year = month.start.getFullYear();
    const monthIndex = month.start.getMonth();
    const days = Array.from(new Set([baseDay, baseDay + 14].map((day) => clampDay(year, monthIndex, day))));
    return days
      .map((day) => recurringDateForMonth(year, monthIndex, day))
      .filter((date) => date >= startDate);
  }

  if (type === "ANUAL" || type === "YEARLY") {
    const recurrenceMonth = record.mesRecorrencia ?? startDate.getMonth() + 1;
    if (recurrenceMonth !== month.start.getMonth() + 1) {
      return [];
    }
  }

  const recurrenceDay = record.diaRecorrencia ?? startDate.getDate();
  const date = recurringDateForMonth(month.start.getFullYear(), month.start.getMonth(), recurrenceDay);
  return date >= startDate ? [date] : [];
}

function recurringOccurrenceDatesForPeriod(record: IncomeReceiptRecord, period: DateRange, fallback = "MENSAL") {
  const dates: Date[] = [];
  let cursor = new Date(period.start.getFullYear(), period.start.getMonth(), 1);
  const endMonth = new Date(period.end.getFullYear(), period.end.getMonth(), 1);

  while (cursor <= endMonth) {
    dates.push(
      ...recurringOccurrenceDatesForMonth(record, getMonthRange(cursor), fallback).filter((date) =>
        isInRange(date, period)
      )
    );
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return dates;
}

export function incomeOccurrenceDatesForPeriod(income: IncomeReceiptRecord, period: DateRange) {
  if (incomeIsInstallmentPlan(income)) {
    return buildIncomeInstallments(income)
      .filter((installment) => isInRange(installment.date, period))
      .map((installment) => installment.date);
  }

  if (!income.recorrente) {
    const date = startOfDay(parseDate(income.data));
    return isInRange(date, period) ? [date] : [];
  }

  return recurringOccurrenceDatesForPeriod(income, period).filter(
    (date) => !income.dataFim || calendarDateOnOrBefore(date, parseDate(income.dataFim))
  );
}

export function incomeAmountForPeriod(income: IncomeReceiptRecord, period: DateRange) {
  return incomeInstallmentParcelAmount(income) * incomeOccurrenceDatesForPeriod(income, period).length;
}

export function buildPeriodIncomeReceipts(
  incomes: Array<IncomeReceiptRecord & { id: string; descricao: string }>,
  period: DateRange
): PeriodIncomeReceipt[] {
  const receipts: PeriodIncomeReceipt[] = [];
  const href = hrefForTab("incomes");

  for (const income of incomes) {
    if (incomeIsInstallmentPlan(income)) {
      for (const installment of buildIncomeInstallments(income)) {
        if (!isInRange(installment.date, period)) {
          continue;
        }

        receipts.push({
          description: income.descricao,
          date: installment.date,
          amount: installment.amount,
          kind: "parcelada",
          detailLabel: income.quantidadeRecorrencias
            ? `Parcela ${installment.number}/${income.quantidadeRecorrencias}`
            : undefined,
          resourceId: income.id,
          href,
        });
      }
      continue;
    }

    const amount = incomeInstallmentParcelAmount(income);
    const kind: PeriodIncomeKind = income.recorrente ? "recorrente" : "isolada";
    const detailLabel = income.recorrente ? incomeRecurrenceLabel(income) : undefined;

    for (const date of incomeOccurrenceDatesForPeriod(income, period)) {
      receipts.push({
        description: income.descricao,
        date,
        amount,
        kind,
        detailLabel,
        resourceId: income.id,
        href,
      });
    }
  }

  return receipts.sort(
    (left, right) =>
      left.date.getTime() - right.date.getTime() ||
      left.description.localeCompare(right.description, "pt-BR")
  );
}

export function totalIncomeForPeriod(incomes: IncomeReceiptRecord[], period: DateRange) {
  return incomes.reduce((sum, income) => sum + incomeAmountForPeriod(income, period), 0);
}

export function incomeOccurrenceDatesForMonth(income: IncomeReceiptRecord, month: MonthRange) {
  if (incomeIsInstallmentPlan(income)) {
    return buildIncomeInstallments(income)
      .filter((installment) => isInMonth(installment.date, month))
      .map((installment) => installment.date);
  }

  if (!income.recorrente) {
    const date = startOfDay(parseDate(income.data));
    return isInMonth(date, month) ? [date] : [];
  }

  return recurringOccurrenceDatesForMonth(income, month).filter(
    (date) => !income.dataFim || calendarDateOnOrBefore(date, parseDate(income.dataFim))
  );
}

export function incomeAmountForMonth(income: IncomeReceiptRecord, month: MonthRange) {
  return incomeInstallmentParcelAmount(income) * incomeOccurrenceDatesForMonth(income, month).length;
}

export function totalIncomeForMonth(incomes: IncomeReceiptRecord[], referenceDate = new Date()) {
  const month = getMonthRange(referenceDate);
  return incomes.reduce((sum, income) => sum + incomeAmountForMonth(income, month), 0);
}

const RECURRENCE_TYPE_SORT_ORDER: Record<string, number> = {
  SEMANAL: 0,
  WEEKLY: 0,
  QUINZENAL: 1,
  BIWEEKLY: 1,
  MENSAL: 2,
  MONTHLY: 2,
  ANUAL: 3,
  YEARLY: 3,
};

export function incomeDisplayCategory(income: IncomeReceiptRecord) {
  if (incomeIsInstallmentPlan(income)) {
    return 2;
  }

  if (!income.recorrente) {
    return 1;
  }

  return 0;
}

export function incomeRecurrenceSortKey(income: IncomeReceiptRecord) {
  return incomeDisplayCategory(income);
}

export function compareIncomesByRecurrenceType(
  left: IncomeReceiptRecord & { descricao: string },
  right: IncomeReceiptRecord & { descricao: string }
) {
  const byCategory = incomeDisplayCategory(left) - incomeDisplayCategory(right);
  if (byCategory !== 0) {
    return byCategory;
  }

  if (incomeDisplayCategory(left) === 0) {
    const leftType = RECURRENCE_TYPE_SORT_ORDER[left.tipoRecorrencia ?? "MENSAL"] ?? 99;
    const rightType = RECURRENCE_TYPE_SORT_ORDER[right.tipoRecorrencia ?? "MENSAL"] ?? 99;
    if (leftType !== rightType) {
      return leftType - rightType;
    }
  }

  return left.descricao.localeCompare(right.descricao, "pt-BR");
}
