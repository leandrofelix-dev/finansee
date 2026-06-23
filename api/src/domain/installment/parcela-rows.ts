import {
  chargeDateForInstallmentNumber,
  invoiceMonthYearForChargeDate,
} from "../card/billing-cycle.js";
import { moneyAmount } from "../money.js";

export type InstallmentForParcelaRows = {
  formaPagamento: string;
  cartaoId: string | null;
  cartao?: { diaFechamento: number } | null;
  dataInicio: Date;
  parcelaInicial: number;
  quantidadeParcelas: number;
  valorParcela: Parameters<typeof moneyAmount>[0];
};

export type ParcelaRowDraft = {
  numero: number;
  valor: number;
  dataCobranca: Date;
  mes: number;
  ano: number;
};

function invoiceMonthForInstallmentNumber(
  installment: InstallmentForParcelaRows,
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

export type InstallmentForParcelaRows = {
  formaPagamento: string;
  cartaoId: string | null;
  cartao?: { diaFechamento: number } | null;
  dataInicio: Date;
  parcelaInicial: number;
  quantidadeParcelas: number;
  valorParcela: Parameters<typeof moneyAmount>[0];
  valorTotal?: Parameters<typeof moneyAmount>[0];
};

function parcelAmountForRow(installment: InstallmentForParcelaRows, numero: number) {
  const count = installment.quantidadeParcelas;
  const total =
    installment.valorTotal !== undefined
      ? moneyAmount(installment.valorTotal)
      : moneyAmount(installment.valorParcela) * count;
  const base = Math.floor((total * 100) / count) / 100;
  if (numero < count) {
    return base;
  }
  return Math.round((total - base * (count - 1)) * 100) / 100;
}

export function buildParcelaRows(installment: InstallmentForParcelaRows): ParcelaRowDraft[] {
  return Array.from({ length: installment.quantidadeParcelas }, (_, index) => {
    const numero = index + 1;
    const dataCobranca = chargeDateForInstallmentNumber(
      installment.dataInicio,
      installment.parcelaInicial,
      numero
    );
    const { mes, ano } = invoiceMonthForInstallmentNumber(installment, numero);

    return {
      numero,
      valor: parcelAmountForRow(installment, numero),
      dataCobranca,
      mes,
      ano,
    };
  });
}

export function uniqueInvoicePeriods(rows: ParcelaRowDraft[]) {
  const seen = new Set<string>();
  const periods: Array<{ mes: number; ano: number }> = [];

  for (const row of rows) {
    const key = `${row.ano}-${row.mes}`;
    if (seen.has(key)) continue;
    seen.add(key);
    periods.push({ mes: row.mes, ano: row.ano });
  }

  return periods;
}
