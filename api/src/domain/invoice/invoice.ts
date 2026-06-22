import { installmentParcelInInvoiceMonth } from "../card/billing-cycle.js";
import { moneyAmount } from "../money.js";

type InstallmentForInvoice = {
  id: string;
  cartaoId: string | null;
  formaPagamento: string;
  dataInicio: Date;
  parcelaInicial: number;
  quantidadeParcelas: number;
  valorParcela: Parameters<typeof moneyAmount>[0];
};

export function computeInvoiceExpectedAmount(
  cartaoId: string,
  mes: number,
  ano: number,
  diaFechamento: number,
  installments: InstallmentForInvoice[]
) {
  return installments
    .filter(
      (installment) =>
        installment.formaPagamento === "CARTAO" &&
        installment.cartaoId === cartaoId
    )
    .reduce((sum, installment) => {
      for (
        let installmentNumber = installment.parcelaInicial;
        installmentNumber <= installment.quantidadeParcelas;
        installmentNumber += 1
      ) {
        if (
          installmentParcelInInvoiceMonth({
            startDate: installment.dataInicio,
            currentInstallment: installment.parcelaInicial,
            totalInstallments: installment.quantidadeParcelas,
            installmentNumber,
            invoiceMonth: mes,
            invoiceYear: ano,
            closingDay: diaFechamento,
          })
        ) {
          return sum + moneyAmount(installment.valorParcela);
        }
      }

      return sum;
    }, 0);
}

export function invoiceEffectiveAmount(invoice: {
  valorReal: number;
  valorEsperado: number | null;
  valorRealManual: boolean;
}) {
  if (invoice.valorRealManual) {
    return invoice.valorReal;
  }
  return invoice.valorEsperado ?? invoice.valorReal;
}
