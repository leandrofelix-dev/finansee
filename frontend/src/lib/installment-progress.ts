import type { PaymentMethod } from "@/lib/payment-method";

export type InstallmentForProgress = {
  paymentMethod: PaymentMethod | string;
  cardId?: string | null;
  startDate: string;
  currentInstallment: number;
  totalInstallments: number;
};

export type InvoiceForProgress = {
  cardId: string;
  month: number;
  year: number;
  status: string;
};

function monthsBetween(start: Date, end: Date) {
  return (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth();
}

export function installmentNumberForMonth(
  startDate: Date | string,
  currentInstallment: number,
  monthDate: Date
) {
  const start = typeof startDate === "string" ? new Date(startDate) : startDate;
  return currentInstallment + monthsBetween(start, monthDate);
}

export function invoiceMonthForInstallmentNumber(
  installment: InstallmentForProgress,
  installmentNumber: number
) {
  const start = new Date(installment.startDate);
  const date = new Date(start.getFullYear(), start.getMonth(), 1);
  date.setMonth(date.getMonth() + (installmentNumber - installment.currentInstallment));
  return { month: date.getMonth() + 1, year: date.getFullYear() };
}

function findInvoice(invoices: InvoiceForProgress[], cardId: string, month: number, year: number) {
  return invoices.find(
    (invoice) => invoice.cardId === cardId && invoice.month === month && invoice.year === year
  );
}

export function countPaidInstallments(
  installment: InstallmentForProgress,
  invoices: InvoiceForProgress[]
) {
  if (installment.paymentMethod === "CASH") {
    return Math.max(0, installment.currentInstallment - 1);
  }

  if (installment.paymentMethod !== "CARD" || !installment.cardId) {
    return Math.max(0, installment.currentInstallment - 1);
  }

  let paid = 0;
  for (let installmentNumber = 1; installmentNumber <= installment.totalInstallments; installmentNumber += 1) {
    const { month, year } = invoiceMonthForInstallmentNumber(installment, installmentNumber);
    const invoice = findInvoice(invoices, installment.cardId, month, year);
    if (invoice?.status === "PAGA") {
      paid += 1;
    }
  }

  return paid;
}

export function getInstallmentProgress(
  installment: InstallmentForProgress,
  invoices: InvoiceForProgress[]
) {
  const total = installment.totalInstallments;
  const paid = countPaidInstallments(installment, invoices);
  const remaining = Math.max(0, total - paid);
  const progress = total > 0 ? Math.min(100, (paid / total) * 100) : 0;
  const current = Math.min(Math.max(1, paid + 1), total);

  return { paid, total, remaining, progress, current };
}

export function installmentIsFinished(
  installment: InstallmentForProgress,
  invoices: InvoiceForProgress[]
) {
  const { paid, total } = getInstallmentProgress(installment, invoices);
  return paid >= total;
}
