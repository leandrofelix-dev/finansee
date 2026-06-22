export type PaymentMethod = "DINHEIRO" | "CARTAO";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  DINHEIRO: "Dinheiro",
  CARTAO: "Cartão",
};

export function paymentMethodLabel(method?: string | null) {
  if (method === "DINHEIRO" || method === "CASH") return PAYMENT_METHOD_LABELS.DINHEIRO;
  if (method === "CARTAO" || method === "CARD") return PAYMENT_METHOD_LABELS.CARTAO;
  return PAYMENT_METHOD_LABELS.CARTAO;
}

export function installmentPaymentSummary(installment: {
  formaPagamento?: PaymentMethod | string | null;
  descricaoFormaPagamento?: string | null;
  cartao?: { nome: string } | null;
}) {
  const method =
    installment.formaPagamento === "DINHEIRO" || installment.formaPagamento === "CASH"
      ? "DINHEIRO"
      : "CARTAO";
  const methodLabel = paymentMethodLabel(method);

  if (method === "CARTAO" && installment.cartao?.nome) {
    return installment.descricaoFormaPagamento?.trim()
      ? `${methodLabel} · ${installment.cartao.nome} · ${installment.descricaoFormaPagamento.trim()}`
      : `${methodLabel} · ${installment.cartao.nome}`;
  }

  return installment.descricaoFormaPagamento?.trim()
    ? `${methodLabel} · ${installment.descricaoFormaPagamento.trim()}`
    : methodLabel;
}
