import { describe, expect, it } from "vitest";

import {
  apiFieldsToPurchaseDate,
  computeParcelaInicial,
  installmentSchedulePreview,
  purchaseDateToApiFields,
} from "@/lib/installment-schedule";

describe("installment-schedule", () => {
  it("computes current parcel from purchase date", () => {
    expect(computeParcelaInicial("2026-01-15", 12, new Date(2026, 0, 20))).toBe("1");
    expect(computeParcelaInicial("2026-01-15", 12, new Date(2026, 1, 20))).toBe("2");
    expect(computeParcelaInicial("2026-01-15", 12, new Date(2026, 1, 10))).toBe("1");
    expect(computeParcelaInicial("2026-01-15", 5, new Date(2027, 0, 20))).toBe("5");
  });

  it("converts purchase date and parcel to API fields", () => {
    expect(
      purchaseDateToApiFields({
        dataCompra: "2026-01-15",
        parcelaInicial: 1,
      })
    ).toEqual({
      dataInicio: "2026-01-15",
      parcelaInicial: 1,
    });

    expect(
      purchaseDateToApiFields({
        dataCompra: "2026-01-15",
        parcelaInicial: 3,
      })
    ).toEqual({
      dataInicio: "2026-03-15",
      parcelaInicial: 3,
    });
  });

  it("reconstructs purchase date when editing", () => {
    expect(
      apiFieldsToPurchaseDate({
        dataInicio: "2026-03-15",
        parcelaInicial: 3,
      })
    ).toBe("2026-01-15");
  });

  it("builds card schedule preview with invoice month", () => {
    const preview = installmentSchedulePreview({
      dataCompra: "2026-06-15",
      parcelaInicial: "1",
      quantidadeParcelas: "5",
      formaPagamento: "CARTAO",
      diaFechamento: 5,
    });

    expect(preview).toContain("Parcela atual: 1 de 5");
    expect(preview).toContain("fatura:");
  });

  it("maps Jan 28 purchase to February invoice in preview (RN-026a)", () => {
    const preview = installmentSchedulePreview({
      dataCompra: "2026-01-28",
      parcelaInicial: "1",
      quantidadeParcelas: "3",
      formaPagamento: "CARTAO",
      diaFechamento: 5,
    });

    expect(preview).toContain("fatura: fev de 2026");
  });

  it("maps Jan 06 purchase to February invoice in preview (corrected Regra 2)", () => {
    const preview = installmentSchedulePreview({
      dataCompra: "2026-01-06",
      parcelaInicial: "1",
      quantidadeParcelas: "3",
      formaPagamento: "CARTAO",
      diaFechamento: 5,
    });

    expect(preview).toContain("fatura: fev de 2026");
  });

  it("builds cash schedule preview without invoice", () => {
    const preview = installmentSchedulePreview({
      dataCompra: "2026-06-15",
      parcelaInicial: "2",
      quantidadeParcelas: "5",
      formaPagamento: "DINHEIRO",
    });

    expect(preview).toContain("Parcela atual: 2 de 5");
    expect(preview).not.toContain("fatura:");
  });
});
