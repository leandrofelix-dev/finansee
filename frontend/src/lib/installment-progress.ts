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
