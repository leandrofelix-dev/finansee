import { describe, expect, it } from "vitest";

import { parseLocalDateInput } from "../../src/domain/dates.js";
import { buildIncomeData } from "../../src/domain/income/income.js";
import { createMovimentoPatrimonialSchema } from "../../src/http/schemas/movimentoPatrimonial.schema.js";

describe("civil date parsing (America/Sao_Paulo safe)", () => {
  it("parses YYYY-MM-DD as the same local calendar day at noon", () => {
    const date = parseLocalDateInput("2026-09-09");
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(8);
    expect(date.getDate()).toBe(9);
    expect(date.getHours()).toBe(12);
  });

  it("keeps isolated income on the selected civil day", () => {
    const data = buildIncomeData({
      descricao: "QA Income",
      valor: 100,
      tipoRecorrencia: "NENHUMA",
      data: "2026-09-09",
    });

    expect(data.data.getFullYear()).toBe(2026);
    expect(data.data.getMonth()).toBe(8);
    expect(data.data.getDate()).toBe(9);
  });

  it("parses reserve aporte dates without UTC midnight shift", () => {
    const parsed = createMovimentoPatrimonialSchema.parse({
      escopo: "RESERVA_EMERGENCIA",
      tipo: "APORTE",
      valor: 500,
      data: "2026-09-09",
      descricao: "QA Reserve",
    });

    expect(parsed.data.getFullYear()).toBe(2026);
    expect(parsed.data.getMonth()).toBe(8);
    expect(parsed.data.getDate()).toBe(9);
  });
});
