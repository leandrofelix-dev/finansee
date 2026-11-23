/** RN-130: cartão obrigatório apenas para pagamento em cartão. */
export declare function installmentRequiresCard(formaPagamento: string): formaPagamento is "CARTAO" | "CARD" | "CARTÃO";
/** RN-139: filtro de cartão na listagem só quando método é cartão. */
export declare function installmentFilterShowCard(paymentMethodFilter: string): paymentMethodFilter is "CARTAO";
/** RN-131: detalhes de forma de pagamento (PIX etc.) só para dinheiro. */
export declare function installmentShowPaymentDetails(formaPagamento: string): formaPagamento is "DINHEIRO" | "CASH";
/** RN-133: auto-cálculo de parcela inicial só na criação. */
export declare function installmentAutoParcelaInicial(isEditing: boolean): boolean;
/** RN-132 */
export declare function validateParcelaInicial(parcela: number, total: number): boolean;
/** RN-140 / RN-138: parcela de cartão paga via fatura. */
export declare function installmentParcelPaymentViaInvoice(formaPagamento: string): formaPagamento is "CARTAO" | "CARD" | "CARTÃO";
/** RN-134 */
export declare function debtShowRecurringFields(recorrente: boolean): boolean;
/** RN-135 */
export declare function debtShowPaidStatus(recorrente: boolean): boolean;
/** RN-143 */
export declare function debtUsesPeriodPayments(recorrente: boolean): boolean;
/** RN-136 / RN-137 */
export declare function invoiceFieldEditable(field: string, isEditing: boolean): boolean;
export declare function invoiceIdentityLocked(isEditing: boolean): boolean;
/** RN-138 */
export declare function canMarkInstallmentPayment(formaPagamento?: string | null): formaPagamento is "DINHEIRO" | "CASH";
/** RN-147: gasto avulso pode ser lançado em um cartão; a data define a fatura. */
export declare function miscTransactionAllowsCardLink(): boolean;
//# sourceMappingURL=form-rules.d.ts.map