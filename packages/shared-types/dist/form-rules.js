/** RN-130: cartão obrigatório apenas para pagamento em cartão. */
export function installmentRequiresCard(formaPagamento) {
    return formaPagamento === "CARTAO" || formaPagamento === "CARD" || formaPagamento === "CARTÃO";
}
/** RN-139: filtro de cartão na listagem só quando método é cartão. */
export function installmentFilterShowCard(paymentMethodFilter) {
    return paymentMethodFilter === "CARTAO";
}
/** RN-131: detalhes de forma de pagamento (PIX etc.) só para dinheiro. */
export function installmentShowPaymentDetails(formaPagamento) {
    return formaPagamento === "DINHEIRO" || formaPagamento === "CASH";
}
/** RN-133: auto-cálculo de parcela inicial só na criação. */
export function installmentAutoParcelaInicial(isEditing) {
    return !isEditing;
}
/** RN-132 */
export function validateParcelaInicial(parcela, total) {
    return Number.isInteger(parcela) && parcela >= 1 && parcela <= total;
}
/** RN-140 / RN-138: parcela de cartão paga via fatura. */
export function installmentParcelPaymentViaInvoice(formaPagamento) {
    return installmentRequiresCard(formaPagamento);
}
/** RN-134 */
export function debtShowRecurringFields(recorrente) {
    return recorrente;
}
/** RN-135 */
export function debtShowPaidStatus(recorrente) {
    return !recorrente;
}
/** RN-143 */
export function debtUsesPeriodPayments(recorrente) {
    return recorrente;
}
/** RN-136 / RN-137 */
export function invoiceFieldEditable(field, isEditing) {
    if (field === "valorEsperado") {
        return false;
    }
    if (isEditing && (field === "cartaoId" || field === "mes" || field === "ano")) {
        return false;
    }
    return true;
}
export function invoiceIdentityLocked(isEditing) {
    return isEditing;
}
/** RN-138 */
export function canMarkInstallmentPayment(formaPagamento) {
    return formaPagamento === "DINHEIRO" || formaPagamento === "CASH";
}
/** RN-147: gasto avulso pode ser lançado em um cartão; a data define a fatura. */
export function miscTransactionAllowsCardLink() {
    return true;
}
