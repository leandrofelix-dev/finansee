export type PaymentMethod = "CASH" | "CARD";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "Dinheiro",
  CARD: "Cartão",
};

export function paymentMethodLabel(method?: string | null) {
  if (method === "CASH") return PAYMENT_METHOD_LABELS.CASH;
  if (method === "CARD") return PAYMENT_METHOD_LABELS.CARD;
  return PAYMENT_METHOD_LABELS.CARD;
}

export function installmentPaymentSummary(installment: {
  paymentMethod?: PaymentMethod | string | null;
  paymentMethodDescription?: string | null;
  card?: { name: string } | null;
}) {
  const method = installment.paymentMethod === "CASH" ? "CASH" : "CARD";
  const methodLabel = paymentMethodLabel(method);

  if (method === "CARD" && installment.card?.name) {
    return installment.paymentMethodDescription?.trim()
      ? `${methodLabel} · ${installment.card.name} · ${installment.paymentMethodDescription.trim()}`
      : `${methodLabel} · ${installment.card.name}`;
  }

  return installment.paymentMethodDescription?.trim()
    ? `${methodLabel} · ${installment.paymentMethodDescription.trim()}`
    : methodLabel;
}
