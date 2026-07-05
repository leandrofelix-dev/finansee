import { describe, expect, it } from "vitest";
import { recurrenceLabel } from "../../src/domain/income/income.js";

describe("recurrenceLabel", () => {
  it("formats isolated income", () => {
    const label = recurrenceLabel({
      recorrente: false,
      data: "2026-06-20",
    });

    expect(label).toMatch(/^Isolada · /);
  });

  it("formats monthly recurrence", () => {
    const label = recurrenceLabel({
      recorrente: true,
      tipoRecorrencia: "MENSAL",
      diaRecorrencia: 5,
      data: "2026-01-05",
    });

    expect(label).toBe("Mensal · dia 5");
  });

  it("formats weekly recurrence", () => {
    const label = recurrenceLabel({
      recorrente: true,
      tipoRecorrencia: "SEMANAL",
      diaRecorrencia: 1,
      data: "2026-01-05",
    });

    expect(label).toBe("Semanal · Segunda");
  });

  it("formats biweekly recurrence", () => {
    const label = recurrenceLabel({
      recorrente: true,
      tipoRecorrencia: "QUINZENAL",
      diaRecorrencia: 5,
      data: "2026-01-05",
    });

    expect(label).toBe("Quinzenal · dias 5 e 19");
  });

  it("formats annual recurrence", () => {
    const label = recurrenceLabel({
      recorrente: true,
      tipoRecorrencia: "ANUAL",
      diaRecorrencia: 5,
      mesRecorrencia: 6,
      data: "2026-06-05",
    });

    expect(label).toBe("Anual · 05/06");
  });

  it("appends limited recurrence count", () => {
    const label = recurrenceLabel({
      recorrente: true,
      tipoRecorrencia: "MENSAL",
      diaRecorrencia: 5,
      quantidadeRecorrencias: 12,
      data: "2026-01-05",
    });

    expect(label).toBe("Mensal · dia 5 · 12 parcelas");
  });
});
