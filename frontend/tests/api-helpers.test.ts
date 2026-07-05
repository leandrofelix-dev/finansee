import { describe, expect, it } from "vitest";
import { incomeRecurrenceLabel } from "@/lib/api-helpers";

describe("incomeRecurrenceLabel", () => {
  it("labels isolated income with formatted date", () => {
    expect(
      incomeRecurrenceLabel({
        recorrente: false,
        data: "2026-06-20",
      })
    ).toMatch(/Isolada ·/);
  });

  it("labels monthly recurring income", () => {
    expect(
      incomeRecurrenceLabel({
        recorrente: true,
        data: "2026-06-05",
        tipoRecorrencia: "MENSAL",
        diaRecorrencia: 5,
      })
    ).toBe("Mensal · dia 5");
  });

  it("labels weekly recurring income", () => {
    expect(
      incomeRecurrenceLabel({
        recorrente: true,
        data: "2026-06-05",
        tipoRecorrencia: "SEMANAL",
        diaRecorrencia: 1,
      })
    ).toBe("Semanal · Segunda");
  });

  it("labels counted recurrence with parcel count", () => {
    expect(
      incomeRecurrenceLabel({
        recorrente: true,
        data: "2026-06-05",
        tipoRecorrencia: "MENSAL",
        diaRecorrencia: 10,
        quantidadeRecorrencias: 3,
      })
    ).toBe("Mensal · dia 10 · 3 parcelas");
  });

  it("uses API recurrenceLabel when provided", () => {
    expect(
      incomeRecurrenceLabel({
        recorrente: true,
        data: "2026-06-05",
        recurrenceLabel: "Custom label",
      })
    ).toBe("Custom label");
  });
});
