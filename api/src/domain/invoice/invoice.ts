import { installmentParcelInInvoiceMonth, invoiceMonthYearForChargeDate } from "../card/billing-cycle.js";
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

export type CardChargeForInvoice = {
  cartaoId: string | null;
  tipo: string;
  data: Date;
  valor: Parameters<typeof moneyAmount>[0];
  compraParceladaId?: string | null;
};

/** Saída avulsa no cartão entra na fatura do fechamento da data da compra. */
export function cardChargeInInvoiceMonth(
  charge: CardChargeForInvoice,
  cartaoId: string,
  mes: number,
  ano: number,
  diaFechamento: number
) {
  if (charge.tipo !== "SAIDA" || charge.compraParceladaId || charge.cartaoId !== cartaoId) {
    return false;
  }

  const billing = invoiceMonthYearForChargeDate(charge.data, diaFechamento);
  return billing.month === mes && billing.year === ano;
}

export function computeInvoiceExpectedAmount(
  cartaoId: string,
  mes: number,
  ano: number,
  diaFechamento: number,
  installments: InstallmentForInvoice[],
  charges: CardChargeForInvoice[] = []
) {
  const installmentTotal = installments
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

  const chargeTotal = charges.reduce((sum, charge) => {
    if (!cardChargeInInvoiceMonth(charge, cartaoId, mes, ano, diaFechamento)) {
      return sum;
    }

    return sum + moneyAmount(charge.valor);
  }, 0);

  return Math.round((installmentTotal + chargeTotal) * 100) / 100;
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
