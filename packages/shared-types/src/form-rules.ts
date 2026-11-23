/** RN-130: cartão obrigatório apenas para pagamento em cartão. */
export function installmentRequiresCard(formaPagamento: string) {
  return formaPagamento === "CARTAO" || formaPagamento === "CARD" || formaPagamento === "CARTÃO";
}

/** RN-139: filtro de cartão na listagem só quando método é cartão. */
export function installmentFilterShowCard(paymentMethodFilter: string) {
  return paymentMethodFilter === "CARTAO";
}

/** RN-131: detalhes de forma de pagamento (PIX etc.) só para dinheiro. */
export function installmentShowPaymentDetails(formaPagamento: string) {
  return formaPagamento === "DINHEIRO" || formaPagamento === "CASH";
}

/** RN-133: auto-cálculo de parcela inicial só na criação. */
export function installmentAutoParcelaInicial(isEditing: boolean) {
  return !isEditing;
}

/** RN-132 */
export function validateParcelaInicial(parcela: number, total: number) {
  return Number.isInteger(parcela) && parcela >= 1 && parcela <= total;
}

/** RN-140 / RN-138: parcela de cartão paga via fatura. */
export function installmentParcelPaymentViaInvoice(formaPagamento: string) {
  return installmentRequiresCard(formaPagamento);
}

/** RN-134 */
export function debtShowRecurringFields(recorrente: boolean) {
  return recorrente;
}

/** RN-135 */
export function debtShowPaidStatus(recorrente: boolean) {
  return !recorrente;
}

/** RN-143 */
export function debtUsesPeriodPayments(recorrente: boolean) {
  return recorrente;
}

/** RN-136 / RN-137 */
export function invoiceFieldEditable(field: string, isEditing: boolean) {
  if (field === "valorEsperado") {
    return false;
  }
  if (isEditing && (field === "cartaoId" || field === "mes" || field === "ano")) {
    return false;
  }
  return true;
}

export function invoiceIdentityLocked(isEditing: boolean) {
  return isEditing;
}

/** RN-138 */
export function canMarkInstallmentPayment(formaPagamento?: string | null) {
  return formaPagamento === "DINHEIRO" || formaPagamento === "CASH";
}

/** RN-147: gasto avulso pode ser lançado em um cartão; a data define a fatura. */
export function miscTransactionAllowsCardLink() {
  return true;
}
