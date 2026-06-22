export type InstallmentParcel = {
  number: number;
  isPaid: boolean;
  month: number;
  year: number;
  invoiceId?: string | null;
};

export type InstallmentWithParcels = {
  totalInstallments: number;
  parcels?: InstallmentParcel[];
};

export function getInstallmentParcels(installment: InstallmentWithParcels) {
  return installment.parcels ?? [];
}

export function countPaidInstallments(installment: InstallmentWithParcels) {
  return getInstallmentParcels(installment).filter((parcel) => parcel.isPaid).length;
}

export function getInstallmentProgress(installment: InstallmentWithParcels) {
  const total = installment.totalInstallments;
  const paid = countPaidInstallments(installment);
  const remaining = Math.max(0, total - paid);
  const progress = total > 0 ? Math.min(100, (paid / total) * 100) : 0;
  const current = Math.min(Math.max(1, paid + 1), total);

  return { paid, total, remaining, progress, current };
}

export function installmentIsFinished(installment: InstallmentWithParcels) {
  const parcels = getInstallmentParcels(installment);
  return parcels.length > 0 && parcels.every((parcel) => parcel.isPaid);
}

export type InstallmentAmountRecord = InstallmentWithParcels & {
  amountPerInstallment: number;
};

export function monthsOverlappingPeriod(startIso: string, endIso: string) {
  const start = new Date(startIso);
  const end = new Date(endIso);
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
  const parcels = getInstallmentParcels(installment);
  if (parcels.length > 0) {
    return parcels.filter((parcel) => !parcel.isPaid).length * installment.amountPerInstallment;
  }

  const { remaining } = getInstallmentProgress(installment);
  return remaining * installment.amountPerInstallment;
}

export function installmentAmountInMonths(
  installment: InstallmentAmountRecord,
  months: Array<{ month: number; year: number }>
) {
  const parcels = getInstallmentParcels(installment);
  if (parcels.length === 0) {
    return 0;
  }

  const matching = parcels.filter(
    (parcel) =>
      !parcel.isPaid && months.some((month) => month.month === parcel.month && month.year === parcel.year)
  );

  return matching.length * installment.amountPerInstallment;
}

export function summarizeInstallments(
  installments: InstallmentAmountRecord[],
  period?: { start: string; end: string; label: string } | null
) {
  const now = new Date();
  const periodMonths = period
    ? monthsOverlappingPeriod(period.start, period.end)
    : [{ month: now.getMonth() + 1, year: now.getFullYear() }];
  const monthLabel =
    period?.label ??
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
