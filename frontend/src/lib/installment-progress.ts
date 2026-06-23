import { moneyAmount } from "@/lib/money";
import { parseLocalDate } from "@/lib/form-dates";

export type InstallmentParcel = {
  numero: number;
  pago: boolean;
  mes: number;
  ano: number;
  faturaCartaoId?: string | null;
};

export type InstallmentWithParcels = {
  quantidadeParcelas: number;
  parcelas?: InstallmentParcel[];
};

export function getInstallmentParcels(installment: InstallmentWithParcels) {
  return [...(installment.parcelas ?? [])].sort((left, right) => left.numero - right.numero);
}

export function countPaidInstallments(installment: InstallmentWithParcels) {
  return getInstallmentParcels(installment).filter((parcel) => parcel.pago).length;
}

export function getInstallmentProgress(installment: InstallmentWithParcels) {
  const total = installment.quantidadeParcelas;
  const paid = countPaidInstallments(installment);
  const remaining = Math.max(0, total - paid);
  const progress = total > 0 ? Math.min(100, (paid / total) * 100) : 0;
  const current = Math.min(Math.max(1, paid + 1), total);

  return { paid, total, remaining, progress, current };
}

export function installmentIsFinished(installment: InstallmentWithParcels) {
  const parcelas = getInstallmentParcels(installment);
  if (parcelas.length > 0) {
    return parcelas.every((parcel) => parcel.pago);
  }

  return false;
}

export type InstallmentAmountRecord = InstallmentWithParcels & {
  valorParcela: number;
};

export function monthsOverlappingPeriod(startIso: string, endIso: string) {
  const start = parseLocalDate(startIso);
  const end = parseLocalDate(endIso);
  if (!start || !end) {
    return [];
  }

  const months: Array<{ month: number; year: number }> = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const endMonth = new Date(end.getFullYear(), end.getMonth(), 1);

  while (cursor <= endMonth) {
    months.push({ month: cursor.getMonth() + 1, year: cursor.getFullYear() });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return months;
}

export function installmentRemainingAmount(installment: InstallmentAmountRecord) {
  const parcelAmount = moneyAmount(installment.valorParcela);
  const parcelas = getInstallmentParcels(installment);
  if (parcelas.length > 0) {
    return parcelas.filter((parcel) => !parcel.pago).length * parcelAmount;
  }

  const { remaining } = getInstallmentProgress(installment);
  return remaining * parcelAmount;
}

export function installmentAmountInMonths(
  installment: InstallmentAmountRecord,
  months: Array<{ month: number; year: number }>
) {
  const parcelas = getInstallmentParcels(installment);
  if (parcelas.length === 0) {
    return 0;
  }

  const matching = parcelas.filter(
    (parcel) =>
      !parcel.pago && months.some((month) => month.month === parcel.mes && month.year === parcel.ano)
  );

  return matching.length * moneyAmount(installment.valorParcela);
}

export function summarizeInstallments(
  installments: InstallmentAmountRecord[],
  period?: { inicio: string; fim: string; rotulo: string } | null
) {
  const now = new Date();
  const periodMonths = period
    ? monthsOverlappingPeriod(period.inicio, period.fim)
    : [{ month: now.getMonth() + 1, year: now.getFullYear() }];
  const monthLabel =
    period?.rotulo ??
    new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric" }).format(now);

  let monthTotal = 0;
  let remainingTotal = 0;

  for (const installment of installments) {
    monthTotal += installmentAmountInMonths(installment, periodMonths);
    remainingTotal += installmentRemainingAmount(installment);
  }

  return {
    count: installments.length,
    monthLabel,
    monthTotal,
    remainingTotal,
  };
}
