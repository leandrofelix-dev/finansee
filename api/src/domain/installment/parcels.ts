import {
  chargeDateForInstallmentNumber,
  invoiceMonthYearForChargeDate,
} from "../card/billing-cycle.js";

export type InstallmentParcelRecord = {
  numero: number;
  pago: boolean;
  mes: number;
  ano: number;
  faturaCartaoId: string | null;
};

type InstallmentForParcels = {
  formaPagamento: string;
  cartaoId: string | null;
  cartao?: { diaFechamento: number } | null;
  dataInicio: Date;
  parcelaInicial: number;
  quantidadeParcelas: number;
};

type CashPaymentRecord = {
  numeroParcela: number;
  pago: boolean;
};

type InvoiceRecord = {
  id: string;
  cartaoId: string;
  mes: number;
  ano: number;
  status: string;
};

type StoredParcela = {
  numero: number;
  pago: boolean;
  dataCobranca: Date;
  faturaCartaoId: string | null;
};

export function invoiceMonthForInstallmentNumber(
  installment: InstallmentForParcels,
  installmentNumber: number
) {
  const chargeDate = chargeDateForInstallmentNumber(
    installment.dataInicio,
    installment.parcelaInicial,
    installmentNumber
  );

  if (installment.formaPagamento === "CARTAO") {
    const closingDay = installment.cartao?.diaFechamento ?? 1;
    const billing = invoiceMonthYearForChargeDate(chargeDate, closingDay);
    return { mes: billing.month, ano: billing.year };
  }

  return { mes: chargeDate.getMonth() + 1, ano: chargeDate.getFullYear() };
}

function findInvoice(
  invoices: InvoiceRecord[],
  cartaoId: string,
  mes: number,
  ano: number
) {
  return invoices.find(
    (invoice) => invoice.cartaoId === cartaoId && invoice.mes === mes && invoice.ano === ano
  );
}

export function buildInstallmentParcels(
  installment: InstallmentForParcels,
  cashPayments: CashPaymentRecord[],
  invoices: InvoiceRecord[]
): InstallmentParcelRecord[] {
  const paymentByNumber = new Map(
    cashPayments.map((payment) => [payment.numeroParcela, payment.pago])
  );

  return Array.from({ length: installment.quantidadeParcelas }, (_, index) => {
    const numero = index + 1;
    const { mes, ano } = invoiceMonthForInstallmentNumber(installment, numero);

    if (installment.formaPagamento === "CARTAO" && installment.cartaoId) {
      const invoice = findInvoice(invoices, installment.cartaoId, mes, ano);
      return {
        numero,
        pago: invoice?.status === "PAGA",
        mes,
        ano,
        faturaCartaoId: invoice?.id ?? null,
      };
    }

    return {
      numero,
      pago: paymentByNumber.get(numero) ?? false,
      mes,
      ano,
      faturaCartaoId: null,
    };
  });
}

export function presentParcelsFromStored(
  stored: StoredParcela[],
  invoices: InvoiceRecord[],
  installment?: InstallmentForParcels
): InstallmentParcelRecord[] {
  const invoiceById = new Map(invoices.map((invoice) => [invoice.id, invoice]));
  const paidInvoiceIds = new Set(
    invoices.filter((invoice) => invoice.status === "PAGA").map((invoice) => invoice.id)
  );

  return stored
    .map((parcela) => {
      const linkedInvoice = parcela.faturaCartaoId
        ? invoiceById.get(parcela.faturaCartaoId)
        : undefined;
      let mes = parcela.dataCobranca.getMonth() + 1;
      let ano = parcela.dataCobranca.getFullYear();

      if (linkedInvoice) {
        mes = linkedInvoice.mes;
        ano = linkedInvoice.ano;
      } else if (installment?.formaPagamento === "CARTAO") {
        const billing = invoiceMonthForInstallmentNumber(installment, parcela.numero);
        mes = billing.mes;
        ano = billing.ano;
      }

      return {
        numero: parcela.numero,
        pago:
          parcela.faturaCartaoId && paidInvoiceIds.has(parcela.faturaCartaoId)
            ? true
            : parcela.pago,
        mes,
        ano,
        faturaCartaoId: parcela.faturaCartaoId,
      };
    })
    .sort((left, right) => left.numero - right.numero);
}

export function resolveInstallmentParcels(
  installment: InstallmentForParcels,
  cashPayments: CashPaymentRecord[],
  invoices: InvoiceRecord[],
  stored?: StoredParcela[]
) {
  if (stored?.length) {
    return presentParcelsFromStored(stored, invoices, installment);
  }

  return buildInstallmentParcels(installment, cashPayments, invoices);
}

export function countPaidParcels(parcels: InstallmentParcelRecord[]) {
  return parcels.filter((parcel) => parcel.pago).length;
}

export function installmentIsFinished(parcels: InstallmentParcelRecord[]) {
  return parcels.length > 0 && parcels.every((parcel) => parcel.pago);
}

export function nextUnpaidParcel(parcels: InstallmentParcelRecord[]) {
  return parcels.find((parcel) => !parcel.pago)?.numero ?? null;
}
