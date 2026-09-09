import { describe, expect, it } from "vitest";

import {
  fixedExpenseOccurrenceDatesForPeriod,
  fixedExpenseOccursOnDayInPeriod,
} from "../../src/domain/finance/finance-period-helpers.js";
import { getMonthRange } from "../../src/domain/finance/financial-period.js";

describe("fixed expense calendar visibility", () => {
  const expense = {
    valor: 200,
    margemVariacao: 0,
    tipoRecorrencia: "MENSAL",
    diaRecorrencia: 9,
    mesRecorrencia: null,
    diaVencimento: 9,
    dataInicio: new Date(2026, 8, 1, 12, 0, 0, 0),
    dataFim: null,
    ativo: true,
    pagamentos: [{ pago: true, mes: 9, ano: 2026 }],
  };

  it("still occurs on the day when marked paid for the period", () => {
    const day = new Date(2026, 8, 9, 12, 0, 0, 0);
    const period = getMonthRange(day);

    expect(
      fixedExpenseOccursOnDayInPeriod(expense, day, period, { month: 9, year: 2026 })
    ).toBe(true);
    expect(fixedExpenseOccurrenceDatesForPeriod(expense, period)).toHaveLength(1);
  });

  it("includes the creation month when dataInicio is the first day of that month", () => {
    const september = getMonthRange(new Date(2026, 8, 15));
    const dates = fixedExpenseOccurrenceDatesForPeriod(expense, september);

    expect(dates).toHaveLength(1);
    expect(dates[0]?.getDate()).toBe(9);
    expect(dates[0]?.getMonth()).toBe(8);
  });
});
