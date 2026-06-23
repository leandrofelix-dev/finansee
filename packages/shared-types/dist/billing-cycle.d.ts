export declare function clampBillingDay(year: number, month: number, day: number): number;
/** Data em que a parcela entra no cartão (mesmo dia do startDate, deslocado por número). */
export declare function chargeDateForInstallmentNumber(startDate: Date, currentInstallment: number, installmentNumber: number): Date;
/**
 * Mapeia a data da compra/parcela para o mês de referência da fatura (fecha no closingDay desse mês).
 * Compra até o fechamento → fatura desse mês; depois do fechamento → fatura do mês seguinte.
 */
export declare function invoiceMonthYearForChargeDate(chargeDate: Date, closingDay: number): {
    month: number;
    year: number;
};
export declare function installmentParcelInInvoiceMonth(params: {
    startDate: Date;
    currentInstallment: number;
    totalInstallments: number;
    installmentNumber: number;
    invoiceMonth: number;
    invoiceYear: number;
    closingDay: number;
}): boolean;
/** Parcela em andamento com base na data da compra (1ª cobrança = data da compra). */
export declare function currentInstallmentFromPurchaseDate(purchaseDate: Date, today: Date, totalParcels: number): number;
//# sourceMappingURL=billing-cycle.d.ts.map