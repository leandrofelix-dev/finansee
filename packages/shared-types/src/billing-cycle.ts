export function clampBillingDay(year: number, month: number, day: number) {
  return Math.min(day, new Date(year, month + 1, 0).getDate());
}

/** Data em que a parcela entra no cartão (mesmo dia do startDate, deslocado por número). */
export function chargeDateForInstallmentNumber(
  startDate: Date,
  currentInstallment: number,
  installmentNumber: number
) {
  const start = new Date(startDate);
  const anchorDay = start.getDate();
  const monthOffset = installmentNumber - currentInstallment;
  const target = new Date(start.getFullYear(), start.getMonth(), 1);
  target.setMonth(target.getMonth() + monthOffset);
  const clampedDay = clampBillingDay(target.getFullYear(), target.getMonth(), anchorDay);
  return new Date(target.getFullYear(), target.getMonth(), clampedDay);
}

/**
 * Mapeia a data da compra/parcela para o mês de referência da fatura (fecha no closingDay desse mês).
 * Compra até o fechamento → fatura desse mês; depois do fechamento → fatura do mês seguinte.
 */
export function invoiceMonthYearForChargeDate(chargeDate: Date, closingDay: number) {
  const year = chargeDate.getFullYear();
  const month = chargeDate.getMonth();
  const day = chargeDate.getDate();
  const closingThisMonth = clampBillingDay(year, month, closingDay);

  if (day <= closingThisMonth) {
    return { month: month + 1, year };
  }

  const nextMonth = new Date(year, month + 1, 1);
  return { month: nextMonth.getMonth() + 1, year: nextMonth.getFullYear() };
}

export function installmentParcelInInvoiceMonth(params: {
  startDate: Date;
  currentInstallment: number;
  totalInstallments: number;
  installmentNumber: number;
  invoiceMonth: number;
  invoiceYear: number;
  closingDay: number;
}) {
  const { installmentNumber, currentInstallment, totalInstallments } = params;
  if (installmentNumber < currentInstallment || installmentNumber > totalInstallments) {
    return false;
  }

  const chargeDate = chargeDateForInstallmentNumber(
    params.startDate,
    params.currentInstallment,
    installmentNumber
  );
  const billing = invoiceMonthYearForChargeDate(chargeDate, params.closingDay);
  return billing.month === params.invoiceMonth && billing.year === params.invoiceYear;
}

function monthsBetween(start: Date, end: Date) {
  return (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth();
}

/** Parcela em andamento com base na data da compra (1ª cobrança = data da compra). */
export function currentInstallmentFromPurchaseDate(
  purchaseDate: Date,
  today: Date,
  totalParcels: number
) {
  const firstCharge = new Date(purchaseDate.getFullYear(), purchaseDate.getMonth(), purchaseDate.getDate());
  let elapsedMonths = monthsBetween(firstCharge, today);

  if (today.getDate() < firstCharge.getDate()) {
    elapsedMonths -= 1;
  }

  const parcel = elapsedMonths + 1;
  return Math.min(Math.max(1, parcel), totalParcels);
}
