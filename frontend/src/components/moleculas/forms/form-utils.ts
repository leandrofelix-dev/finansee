import {
  installmentAutoParcelaInicial,
  installmentFilterShowCard,
  installmentRequiresCard,
  installmentShowPaymentDetails,
  validateParcelaInicial,
} from "@finances/shared-types";

import { purchaseDateToApiFields } from "@/lib/installment-schedule";

export function text(item: Record<string, unknown>, key: string, fallback = "") {
  const value = item[key];
  return value === null || value === undefined ? fallback : String(value);
}

export function numberText(item: Record<string, unknown>, key: string, fallback = "") {
  const value = item[key];
  return typeof value === "number" ? String(value) : text(item, key, fallback);
}

export function booleanText(item: Record<string, unknown>, key: string, fallback = "false") {
  const value = item[key];
  if (typeof value === "boolean") return String(value);
  return text(item, key, fallback);
}

function clampDayForMonth(year: number, month: number, day: number) {
  const lastDay = new Date(year, month, 0).getDate();
  return Math.min(day, lastDay);
}

function removeFormField(form: HTMLFormElement, name: string) {
  const field = form.elements.namedItem(name);
  if (field instanceof HTMLElement) {
    field.remove();
  }
}

export function normalizeIncomeFormBeforeSubmit(
  form: HTMLFormElement,
  tipoRecorrencia: string,
  durationType: string
) {
  if (durationType === "PERMANENT") {
    removeFormField(form, "quantidadeRecorrencias");
    removeFormField(form, "dataFim");
    if (tipoRecorrencia === "MENSAL" || tipoRecorrencia === "SEMANAL") {
      removeFormField(form, "data");
    }
    return;
  }

  if (durationType === "COUNT") {
    removeFormField(form, "dataFim");
  }

  if (tipoRecorrencia !== "MENSAL") {
    return;
  }

  const dayValue = Number((form.elements.namedItem("diaRecorrencia") as HTMLInputElement | null)?.value);
  if (!dayValue) {
    return;
  }

  let dateField = form.elements.namedItem("data") as HTMLInputElement | null;

  const startMonth = (form.elements.namedItem("startMonth") as HTMLInputElement | null)?.value;
  if (!startMonth) {
    return;
  }

  const [year, month] = startMonth.split("-").map(Number);
  if (!year || !month) {
    return;
  }

  const day = clampDayForMonth(year, month, dayValue);
  const normalizedDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  if (!dateField) {
    dateField = document.createElement("input");
    dateField.type = "hidden";
    dateField.name = "data";
    form.appendChild(dateField);
  }

  dateField.value = normalizedDate;
}

export function normalizeInstallmentFormBeforeSubmit(
  form: HTMLFormElement,
  fields: { dataCompra: string; parcelaInicial: string; formaPagamento: string }
) {
  const parcelaInicial = Number.parseInt(fields.parcelaInicial, 10);
  const { dataInicio } = purchaseDateToApiFields({
    dataCompra: fields.dataCompra,
    parcelaInicial: Number.isInteger(parcelaInicial) && parcelaInicial >= 1 ? parcelaInicial : 1,
  });

  let dataField = form.elements.namedItem("dataInicio") as HTMLInputElement | null;

  if (!dataField) {
    dataField = document.createElement("input");
    dataField.type = "hidden";
    dataField.name = "dataInicio";
    form.appendChild(dataField);
  }

  dataField.value = dataInicio;

  if (!installmentRequiresCard(fields.formaPagamento)) {
    removeFormField(form, "cartaoId");
  }

  if (!installmentShowPaymentDetails(fields.formaPagamento)) {
    removeFormField(form, "descricaoFormaPagamento");
  }
}

export function normalizeDebtFormBeforeSubmit(form: HTMLFormElement, recorrente: boolean) {
  if (!recorrente) {
    removeFormField(form, "diaVencimento");
    removeFormField(form, "dataFim");
  } else {
    removeFormField(form, "pago");
  }
}

export function normalizeInvoiceFormBeforeSubmit(form: HTMLFormElement, isEditing: boolean) {
  removeFormField(form, "valorEsperado");
  if (isEditing) {
    removeFormField(form, "cartaoId");
    removeFormField(form, "mes");
    removeFormField(form, "ano");
  }
}

export { installmentAutoParcelaInicial, installmentFilterShowCard, validateParcelaInicial };
