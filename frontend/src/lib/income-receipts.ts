import { moneyAmount } from "@/lib/money";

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
