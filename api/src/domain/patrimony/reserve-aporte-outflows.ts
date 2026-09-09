import { moneyAmount } from "../money.js";
import { isInRange, type DateRange } from "../finance/financial-period.js";

export type ReserveAporteMovement = {
  id: string;
  tipo: string;
  escopo: string;
  valor: Parameters<typeof moneyAmount>[0];
  data: Date;
  descricao: string;
};

type FixedReserveExpense = {
  reservaEmergencia?: boolean;
  valor: number;
  margemVariacao: number;
  pagamentos?: Array<{ pago: boolean; mes: number; ano: number }>;
};

function fixedReserveAmount(expense: FixedReserveExpense) {
  return moneyAmount(expense.valor) * (1 + Math.abs(expense.margemVariacao) / 100);
}

export function isOperationalAporte(movement: Pick<ReserveAporteMovement, "tipo" | "escopo">) {
  return (
    movement.tipo === "APORTE" &&
    (movement.escopo === "RESERVA_EMERGENCIA" || movement.escopo === "OUTRO_INVESTIMENTO")
  );
}

export function reserveAportesInPeriod(movements: ReserveAporteMovement[], period: DateRange) {
  return movements.filter(
    (movement) => isOperationalAporte(movement) && isInRange(movement.data, period)
  );
}

export function reserveAporteAmountForPeriod(movements: ReserveAporteMovement[], period: DateRange) {
  return reserveAportesInPeriod(movements, period).reduce(
    (sum, movement) => sum + moneyAmount(movement.valor),
    0
  );
}

/**
 * When a one-off aporte already liquidates the monthly reserve plan (plan marked paid
 * in the same period), keep the aporte and drop the planned fixed line to avoid
 * counting the same operational cash outflow twice.
 */
export function shouldSkipPaidReservePlanForAportes(
  reserveExpenses: FixedReserveExpense[],
  paymentKey: { month: number; year: number },
  aporteAmount: number
) {
  if (aporteAmount <= 0 || reserveExpenses.length === 0) {
    return false;
  }

  const allPaid = reserveExpenses.every((expense) =>
    Boolean(
      expense.pagamentos?.some(
        (payment) =>
          payment.pago && payment.mes === paymentKey.month && payment.ano === paymentKey.year
      )
    )
  );

  return allPaid;
}

export function paidReservePlanAmountToSkip<T extends FixedReserveExpense>(
  reserveExpenses: T[],
  paymentKey: { month: number; year: number },
  aporteAmount: number,
  amountForExpense: (expense: T) => number = fixedReserveAmount as (expense: T) => number
) {
  if (!shouldSkipPaidReservePlanForAportes(reserveExpenses, paymentKey, aporteAmount)) {
    return 0;
  }

  return reserveExpenses.reduce((sum, expense) => sum + amountForExpense(expense), 0);
}
