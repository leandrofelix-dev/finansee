import { parseLocalDate } from "@/lib/form-dates";
import { moneyAmount } from "@/lib/money";
import type { MovimentoPatrimonial } from "@/types/domain";

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Clamps "today" into the viewed financial period (same idea as API `todayForPeriodView`). */
export function viewDateForPeriod(period: { start: Date; end: Date }, realToday = new Date()) {
  const day = startOfDay(realToday);
  if (day < startOfDay(period.start)) {
    return startOfDay(period.start);
  }
  if (day > startOfDay(period.end)) {
    return startOfDay(period.end);
  }
  return day;
}

export function reserveBalanceAsOf(
  movements: MovimentoPatrimonial[],
  asOf: Date,
  escopo: MovimentoPatrimonial["escopo"] = "RESERVA_EMERGENCIA"
) {
  const boundary = startOfDay(asOf);

  return movements.reduce((sum, movement) => {
    if (movement.escopo !== escopo) {
      return sum;
    }

    const date = parseLocalDate(movement.data);
    if (!date || startOfDay(date) > boundary) {
      return sum;
    }

    const amount = moneyAmount(movement.valor);
    return sum + (movement.tipo === "RETIRADA" ? -amount : amount);
  }, 0);
}
