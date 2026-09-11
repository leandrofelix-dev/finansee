import { describe, expect, it } from "vitest";

import { reserveBalanceAsOf, viewDateForPeriod } from "@/lib/reserve-balance";
import type { MovimentoPatrimonial } from "@/types/domain";

const movements: MovimentoPatrimonial[] = [
  {
    id: "1",
    escopo: "RESERVA_EMERGENCIA",
    tipo: "AJUSTE_INICIAL",
    valor: 5000,
    data: "2026-01-10",
    descricao: "Saldo inicial",
  },
  {
    id: "2",
    escopo: "RESERVA_EMERGENCIA",
    tipo: "APORTE",
    valor: 1500,
    data: "2026-08-10",
    descricao: "Aporte agosto",
  },
  {
    id: "3",
    escopo: "RESERVA_EMERGENCIA",
    tipo: "APORTE",
    valor: 1500,
    data: "2026-09-12",
    descricao: "Aporte setembro",
  },
  {
    id: "4",
    escopo: "OUTRO_INVESTIMENTO",
    tipo: "APORTE",
    valor: 999,
    data: "2026-09-01",
    descricao: "Investimento",
  },
];

describe("reserveBalanceAsOf", () => {
  it("sums reserve movements up to the viewed date", () => {
    expect(reserveBalanceAsOf(movements, new Date(2026, 7, 31))).toBe(6500);
    expect(reserveBalanceAsOf(movements, new Date(2026, 8, 12))).toBe(8000);
  });

  it("ignores investment scope by default", () => {
    expect(reserveBalanceAsOf(movements, new Date(2026, 8, 30))).toBe(8000);
  });
});

describe("viewDateForPeriod", () => {
  it("clamps today into the financial period", () => {
    const period = {
      start: new Date(2026, 7, 12),
      end: new Date(2026, 8, 11),
    };

    expect(viewDateForPeriod(period, new Date(2026, 8, 20))).toEqual(new Date(2026, 8, 11));
    expect(viewDateForPeriod(period, new Date(2026, 6, 1))).toEqual(new Date(2026, 7, 12));
    expect(viewDateForPeriod(period, new Date(2026, 7, 20))).toEqual(new Date(2026, 7, 20));
  });
});
