import { installmentNumberForMonth } from "../finance/finance.js";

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
  installments: InstallmentForInvoice[]
) {
  const monthDate = new Date(year, month - 1, 1);

  return installments
    .filter(
      (installment) =>
        installment.paymentMethod === "CARD" &&
        installment.cardId === cardId
    )
    .filter((installment) => {
      const installmentNumber = installmentNumberForMonth(
        installment.startDate,
        installment.currentInstallment,
        monthDate
      );
      return (
        installmentNumber >= installment.currentInstallment &&
        installmentNumber <= installment.totalInstallments
      );
    })
    .reduce((sum, installment) => sum + installment.amountPerInstallment, 0);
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
