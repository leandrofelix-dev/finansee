import type { FormaPagamento } from "@prisma/client";
import { validateParcelaInicial } from "@finances/shared-types";
import { parseLocalDateInput } from "../dates.js";
import { moneyAmount, toMoneyDecimal } from "../money.js";

export type InstallmentPayload = {
  descricao?: string;
  valorTotal?: unknown;
  quantidadeParcelas?: unknown;
  parcelaInicial?: unknown;
  dataInicio?: string;
  formaPagamento?: string;
  descricaoFormaPagamento?: string | null;
  cartaoId?: unknown;
  categoriaId?: unknown;
};

function parseFormaPagamento(value: unknown): FormaPagamento {
  const normalized = String(value ?? "CARTAO").toUpperCase();
  if (normalized === "CASH" || normalized === "DINHEIRO") {
    return "DINHEIRO";
  }
  if (normalized === "CARD" || normalized === "CARTAO" || normalized === "CARTÃO") {
    return "CARTAO";
  }
  throw new Error("Invalid payment method");
}

function optionalId(value: unknown) {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  return String(value);
}

export function buildInstallmentData(body: InstallmentPayload) {
  const {
    descricao,
    valorTotal,
    quantidadeParcelas,
    parcelaInicial,
    dataInicio,
    descricaoFormaPagamento,
    categoriaId,
  } = body;

  if (!descricao || valorTotal === undefined || !quantidadeParcelas || !dataInicio || !categoriaId) {
    throw new Error("Missing required fields");
  }

  const formaPagamento = parseFormaPagamento(body.formaPagamento);
  const cartaoId = optionalId(body.cartaoId);

  if (formaPagamento === "CARTAO" && !cartaoId) {
    throw new Error("Card is required for card payment method");
  }

  const tAmount = moneyAmount(valorTotal as number);
  const tInstallments = Number.parseInt(String(quantidadeParcelas), 10);
  const curInstallment =
    parcelaInicial !== undefined && parcelaInicial !== ""
      ? Number.parseInt(String(parcelaInicial), 10)
      : 1;

  if (!Number.isFinite(tAmount) || !Number.isInteger(tInstallments) || tInstallments < 1) {
    throw new Error("Invalid installment amounts");
  }

  if (!validateParcelaInicial(curInstallment, tInstallments)) {
    throw new Error("Invalid current installment");
  }

  const descriptionText =
    typeof descricaoFormaPagamento === "string" ? descricaoFormaPagamento.trim() : "";

  const baseParcel = Math.floor((tAmount * 100) / tInstallments) / 100;

  return {
    descricao,
    valorTotal: toMoneyDecimal(tAmount),
    quantidadeParcelas: tInstallments,
    parcelaInicial: curInstallment,
    valorParcela: toMoneyDecimal(baseParcel),
    dataInicio: parseLocalDateInput(dataInicio),
    formaPagamento,
    descricaoFormaPagamento: descriptionText || null,
    cartaoId: formaPagamento === "CARTAO" ? cartaoId : null,
    categoriaId: String(categoriaId),
  };
}

type InstallmentDueDayRecord = {
  formaPagamento: FormaPagamento | string;
  dataInicio: Date;
  cartao?: { diaVencimento: number } | null;
};

export function installmentDueDay(installment: InstallmentDueDayRecord) {
  if (installment.formaPagamento === "CARTAO" && installment.cartao) {
    return installment.cartao.diaVencimento;
  }

  return installment.dataInicio.getDate();
}

export function installmentPaymentLabel(installment: {
  formaPagamento: FormaPagamento | string;
  descricaoFormaPagamento?: string | null;
  cartao?: { nome: string } | null;
}) {
  if (installment.formaPagamento === "CARTAO" && installment.cartao) {
    return installment.cartao.nome;
  }

  return installment.descricaoFormaPagamento?.trim() || "Dinheiro";
}

/** Numeric parcel amount for calculations and sync helpers. */
export function installmentParcelAmount(
  installment: { valorParcela: Parameters<typeof moneyAmount>[0] }
): number {
  return moneyAmount(installment.valorParcela);
}
