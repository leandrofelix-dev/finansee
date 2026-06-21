import { installmentParcelInInvoiceMonth } from "../card/billing-cycle.js";

type InstallmentForInvoice = {
  id: string;
  cardId: string | null;
  paymentMethod: string;
  startDate: Date;
  currentInstallment: number;
  totalInstallments: number;
  amountPerInstallment: number;
};

export function computeInvoiceExpectedAmount(
  cardId: string,
  month: number,
  year: number,
  closingDay: number,
  installments: InstallmentForInvoice[]
) {
  return installments
    .filter(
      (installment) =>
        installment.paymentMethod === "CARD" &&
        installment.cardId === cardId
    )
    .reduce((sum, installment) => {
      for (
        let installmentNumber = installment.currentInstallment;
        installmentNumber <= installment.totalInstallments;
        installmentNumber += 1
      ) {
        if (
          installmentParcelInInvoiceMonth({
            startDate: installment.startDate,
            currentInstallment: installment.currentInstallment,
            totalInstallments: installment.totalInstallments,
            installmentNumber,
            invoiceMonth: month,
            invoiceYear: year,
            closingDay,
          })
        ) {
          return sum + installment.amountPerInstallment;
        }
      }

      return sum;
    }, 0);
}

export function invoiceEffectiveAmount(invoice: {
  realAmount: number;
  expectedAmount: number | null;
  realAmountOverridden: boolean;
}) {
  if (invoice.realAmountOverridden) {
    return invoice.realAmount;
  }
  return invoice.expectedAmount ?? invoice.realAmount;
}
