import {
  chargeDateForInstallmentNumber,
  invoiceMonthYearForChargeDate,
} from "../card/billing-cycle.js";

export type InstallmentParcelRecord = {
  number: number;
  isPaid: boolean;
  month: number;
  year: number;
  invoiceId: string | null;
};

type InstallmentForParcels = {
  paymentMethod: string;
  cardId: string | null;
  card?: { closingDay: number } | null;
  startDate: Date;
  currentInstallment: number;
  totalInstallments: number;
};

type CashPaymentRecord = {
  installmentNumber: number;
  isPaid: boolean;
};

type InvoiceRecord = {
  id: string;
  cardId: string;
  month: number;
  year: number;
  status: string;
};

export function invoiceMonthForInstallmentNumber(
  installment: InstallmentForParcels,
  installmentNumber: number
) {
  const chargeDate = chargeDateForInstallmentNumber(
    installment.startDate,
    installment.currentInstallment,
    installmentNumber
  );

  if (installment.paymentMethod === "CARD") {
    const closingDay = installment.card?.closingDay ?? 1;
    return invoiceMonthYearForChargeDate(chargeDate, closingDay);
  }

  return { month: chargeDate.getMonth() + 1, year: chargeDate.getFullYear() };
}

function findInvoice(
  invoices: InvoiceRecord[],
  cardId: string,
  month: number,
  year: number
) {
  return invoices.find(
    (invoice) => invoice.cardId === cardId && invoice.month === month && invoice.year === year
  );
}

export function buildInstallmentParcels(
  installment: InstallmentForParcels,
  cashPayments: CashPaymentRecord[],
  invoices: InvoiceRecord[]
): InstallmentParcelRecord[] {
  const paymentByNumber = new Map(
    cashPayments.map((payment) => [payment.installmentNumber, payment.isPaid])
  );

  return Array.from({ length: installment.totalInstallments }, (_, index) => {
    const number = index + 1;
    const { month, year } = invoiceMonthForInstallmentNumber(installment, number);

    if (installment.paymentMethod === "CARD" && installment.cardId) {
      const invoice = findInvoice(invoices, installment.cardId, month, year);
      return {
        number,
        isPaid: invoice?.status === "PAGA",
        month,
        year,
        invoiceId: invoice?.id ?? null,
      };
    }

    return {
      number,
      isPaid: paymentByNumber.get(number) ?? false,
      month,
      year,
      invoiceId: null,
    };
  });
}

export function countPaidParcels(parcels: InstallmentParcelRecord[]) {
  return parcels.filter((parcel) => parcel.isPaid).length;
}

export function installmentIsFinished(parcels: InstallmentParcelRecord[]) {
  return parcels.length > 0 && parcels.every((parcel) => parcel.isPaid);
}

export function nextUnpaidParcel(parcels: InstallmentParcelRecord[]) {
  return parcels.find((parcel) => !parcel.isPaid)?.number ?? null;
}
