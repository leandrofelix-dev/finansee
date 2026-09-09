import { describe, expect, it } from "vitest";

import {
  paidReservePlanAmountToSkip,
  reserveAporteAmountForPeriod,
} from "../../src/domain/patrimony/reserve-aporte-outflows.js";
import { getMonthRange } from "../../src/domain/finance/financial-period.js";

describe("reserve aporte outflows", () => {
  const period = getMonthRange(new Date(2026, 8, 15));

  it("sums one-off aportes in the period", () => {
    const amount = reserveAporteAmountForPeriod(
      [
        {
          id: "a1",
          tipo: "APORTE",
          escopo: "RESERVA_EMERGENCIA",
          valor: 777,
          data: new Date(2026, 8, 10, 12),
          descricao: "QA Aporte",
        },
        {
          id: "a2",
          tipo: "RETIRADA",
          escopo: "RESERVA_EMERGENCIA",
          valor: 100,
          data: new Date(2026, 8, 11, 12),
          descricao: "Retirada",
        },
      ],
      period
    );

    expect(amount).toBe(777);
  });

  it("skips paid monthly reserve plan when aportes already liquidated it", () => {
    const skipped = paidReservePlanAmountToSkip(
      [
        {
          reservaEmergencia: true,
          valor: 200,
          margemVariacao: 0,
          pagamentos: [{ pago: true, mes: 9, ano: 2026 }],
        },
      ],
      { month: 9, year: 2026 },
      777
    );

    expect(skipped).toBe(200);
  });

  it("keeps unpaid monthly plan even when there are aportes", () => {
    const skipped = paidReservePlanAmountToSkip(
      [
        {
          reservaEmergencia: true,
          valor: 200,
          margemVariacao: 0,
          pagamentos: [],
        },
      ],
      { month: 9, year: 2026 },
      777
    );

    expect(skipped).toBe(0);
  });
});
