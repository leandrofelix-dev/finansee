import {
  chargeDateForInstallmentNumber,
  currentInstallmentFromPurchaseDate,
  invoiceMonthYearForChargeDate,
} from "@finances/shared-types";

import { parseDateInputValue, parseLocalDate, toDateInputValue } from "@/lib/form-dates";
import type { PaymentMethod } from "@/lib/payment-method";

function parseInstallmentDate(value: string) {
  return parseDateInputValue(value) ?? parseLocalDate(value);
}

function formatMonthYear(date: Date) {
  return date.toLocaleDateString("pt-BR", { month: "short", year: "numeric" }).replace(".", "");
}

function formatInvoiceMonthYear(month: number, year: number) {
  return formatMonthYear(new Date(year, month - 1, 1));
}

export function computeParcelaInicial(
  dataCompra: string,
  quantidadeParcelas: string | number,
  referenceDate = new Date()
) {
  const purchaseDate = parseInstallmentDate(dataCompra);
  const total = Number.parseInt(String(quantidadeParcelas), 10);

  if (!purchaseDate || !Number.isInteger(total) || total < 1) {
    return "1";
  }

  return String(currentInstallmentFromPurchaseDate(purchaseDate, referenceDate, total));
}

export function apiFieldsToPurchaseDate(input: { dataInicio: string; parcelaInicial: number }) {
  const anchor = parseInstallmentDate(input.dataInicio);
  if (!anchor) {
    return "";
  }

  const purchaseDate = chargeDateForInstallmentNumber(anchor, input.parcelaInicial, 1);
  return toDateInputValue(purchaseDate);
}

export function purchaseDateToApiFields(input: { dataCompra: string; parcelaInicial: number }) {
  const purchaseDate = parseInstallmentDate(input.dataCompra);
  if (!purchaseDate) {
    throw new Error("Invalid purchase date");
  }

  const dataInicio = chargeDateForInstallmentNumber(purchaseDate, 1, input.parcelaInicial);

  return {
    dataInicio: toDateInputValue(dataInicio),
    parcelaInicial: input.parcelaInicial,
  };
}

export function buildInstallmentScheduleTable(params: {
  dataCompra: string;
  quantidadeParcelas: string | number;
  diaFechamento: number;
}) {
  const purchaseDate = parseInstallmentDate(params.dataCompra);
  const total = Number.parseInt(String(params.quantidadeParcelas), 10);

  if (!purchaseDate || !Number.isInteger(total) || total < 1) {
    return [];
  }

  return Array.from({ length: total }, (_, index) => {
    const numero = index + 1;
    const chargeDate = chargeDateForInstallmentNumber(purchaseDate, 1, numero);
    const billing = invoiceMonthYearForChargeDate(chargeDate, params.diaFechamento);

    return {
      numero,
      cobrancaLabel: formatMonthYear(chargeDate),
      faturaLabel: formatInvoiceMonthYear(billing.month, billing.year),
    };
  });
}

export function installmentSchedulePreview(params: {
  dataCompra: string;
  parcelaInicial: string;
  quantidadeParcelas: string;
  formaPagamento: PaymentMethod;
  diaFechamento?: number;
}) {
  const purchaseDate = parseInstallmentDate(params.dataCompra);
  const parcel = Number.parseInt(params.parcelaInicial, 10);
  const total = Number.parseInt(params.quantidadeParcelas, 10);

  if (!purchaseDate || !Number.isInteger(parcel) || parcel < 1 || !Number.isInteger(total) || total < 1) {
    return null;
  }

  const nextCharge = chargeDateForInstallmentNumber(purchaseDate, 1, parcel);
  const chargeLabel = formatMonthYear(nextCharge);
  const base = `Parcela atual: ${parcel} de ${total} · próxima cobrança: ${chargeLabel}`;

  if (params.formaPagamento === "CARTAO" && params.diaFechamento) {
    const billing = invoiceMonthYearForChargeDate(nextCharge, params.diaFechamento);
    return `${base} · fatura: ${formatInvoiceMonthYear(billing.month, billing.year)}`;
  }

  return base;
}
