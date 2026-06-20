import type { PaymentMethod } from "@prisma/client";

export type InstallmentPayload = {
  description?: string;
  totalAmount?: unknown;
  totalInstallments?: unknown;
  currentInstallment?: unknown;
  startDate?: string;
  paymentMethod?: string;
  paymentMethodDescription?: string | null;
  cardId?: unknown;
  categoryId?: unknown;
};

function parsePaymentMethod(value: unknown): PaymentMethod {
  const normalized = String(value ?? "CARD").toUpperCase();
  if (normalized === "CASH" || normalized === "DINHEIRO") {
    return "CASH";
  }
  if (normalized === "CARD" || normalized === "CARTAO" || normalized === "CARTÃO") {
    return "CARD";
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
    description,
    totalAmount,
    totalInstallments,
    currentInstallment,
    startDate,
    paymentMethodDescription,
    categoryId,
  } = body;

  if (!description || totalAmount === undefined || !totalInstallments || !startDate || !categoryId) {
    throw new Error("Missing required fields");
  }

  const paymentMethod = parsePaymentMethod(body.paymentMethod);
  const cardId = optionalId(body.cardId);

  if (paymentMethod === "CARD" && !cardId) {
    throw new Error("Card is required for card payment method");
  }

  const tAmount = Number.parseFloat(String(totalAmount));
  const tInstallments = Number.parseInt(String(totalInstallments), 10);
  const curInstallment =
    currentInstallment !== undefined && currentInstallment !== ""
      ? Number.parseInt(String(currentInstallment), 10)
      : 1;

  if (!Number.isFinite(tAmount) || !Number.isInteger(tInstallments) || tInstallments < 1) {
    throw new Error("Invalid installment amounts");
  }

  if (!Number.isInteger(curInstallment) || curInstallment < 1 || curInstallment > tInstallments) {
    throw new Error("Invalid current installment");
  }

  const descriptionText =
    typeof paymentMethodDescription === "string" ? paymentMethodDescription.trim() : "";

  return {
    description,
    totalAmount: tAmount,
    totalInstallments: tInstallments,
    currentInstallment: curInstallment,
    amountPerInstallment: tAmount / tInstallments,
    startDate: new Date(startDate),
    paymentMethod,
    paymentMethodDescription: descriptionText || null,
    cardId: paymentMethod === "CARD" ? cardId : null,
    categoryId: String(categoryId),
  };
}

type InstallmentDueDayRecord = {
  paymentMethod: PaymentMethod | string;
  startDate: Date;
  card?: { dueDay: number } | null;
};

export function installmentDueDay(installment: InstallmentDueDayRecord) {
  if (installment.paymentMethod === "CARD" && installment.card) {
    return installment.card.dueDay;
  }

  return installment.startDate.getDate();
}

export function installmentPaymentLabel(installment: {
  paymentMethod: PaymentMethod | string;
  paymentMethodDescription?: string | null;
  card?: { name: string } | null;
}) {
  if (installment.paymentMethod === "CARD" && installment.card) {
    return installment.card.name;
  }

  return installment.paymentMethodDescription?.trim() || "Dinheiro";
}
