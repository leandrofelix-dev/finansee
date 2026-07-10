import { describe, expect, it } from "vitest";

import {
  getInstallmentSpan,
  getTimelineMonths,
  getTimelineRange,
  layoutInstallmentInTimeline,
  layoutInstallmentInYear,
} from "@/lib/installment-timeline";

describe("installment-timeline", () => {
  const mouseInstallment = {
    id: "mouse",
    descricao: "Mouse Logitech MX Master",
    valorTotal: 800,
    quantidadeParcelas: 8,
    parcelaInicial: 1,
    valorParcela: 100,
    dataInicio: "2026-01-15",
    formaPagamento: "CARTAO" as const,
    categoria: { nome: "Compras", cor: "#d0ebff" },
    cartao: { nome: "Nubank", cor: "#820ad1", diaFechamento: 5 },
    parcelas: [
      { numero: 1, mes: 2, ano: 2026, pago: true },
      { numero: 2, mes: 3, ano: 2026, pago: true },
      { numero: 3, mes: 4, ano: 2026, pago: true },
      { numero: 4, mes: 5, ano: 2026, pago: true },
      { numero: 5, mes: 6, ano: 2026, pago: true },
      { numero: 6, mes: 7, ano: 2026, pago: true },
      { numero: 7, mes: 8, ano: 2026, pago: true },
      { numero: 8, mes: 9, ano: 2026, pago: false },
    ],
  };

  it("uses invoice months from parcelas for card installment span", () => {
    const span = getInstallmentSpan(mouseInstallment);

    expect(span.firstMonth).toEqual(new Date(2026, 1, 1));
    expect(span.lastMonth).toEqual(new Date(2026, 8, 1));

    const layout = layoutInstallmentInYear(span, 2026, mouseInstallment.parcelas);

    expect(layout.bar.colStart).toBe(2);
    expect(layout.bar.colEnd).toBe(10);
    expect(layout.progressLabel).toBe("7/8 pagas");
    expect(layout.visible).toBe(true);
  });

  it("extends timeline months through the first and last installment parcels", () => {
    const installments = [
      {
        ...mouseInstallment,
        id: "sofa",
        descricao: "Sofá",
        parcelas: [
          { numero: 1, mes: 11, ano: 2025, pago: true },
          { numero: 2, mes: 12, ano: 2025, pago: true },
          { numero: 3, mes: 1, ano: 2026, pago: true },
        ],
      },
      mouseInstallment,
      {
        ...mouseInstallment,
        id: "phone",
        descricao: "Celular",
        parcelas: [{ numero: 1, mes: 3, ano: 2027, pago: false }],
      },
    ];

    const range = getTimelineRange(installments, 2026);
    const months = getTimelineMonths(range.startMonth, range.endMonth);

    // Parcel span Nov/2025–Mar/2027, plus 6 months of padding on each side
    expect(range.startMonth).toEqual(new Date(2025, 4, 1));
    expect(range.endMonth).toEqual(new Date(2027, 8, 1));
    expect(months).toHaveLength(29);
    expect(months[0]).toMatchObject({ month: 5, year: 2025, fullName: "Maio 2025" });
    expect(months[months.length - 1]).toMatchObject({
      month: 9,
      year: 2027,
      fullName: "Setembro 2027",
    });

    const sofaSpan = getInstallmentSpan(installments[0]);
    const sofaLayout = layoutInstallmentInTimeline(sofaSpan, months, installments[0].parcelas);

    expect(sofaLayout.visible).toBe(true);
    expect(sofaLayout.bar.colStart).toBe(7);
    expect(sofaLayout.bar.colEnd).toBe(10);

    const phoneSpan = getInstallmentSpan(installments[2]);
    const phoneLayout = layoutInstallmentInTimeline(phoneSpan, months, installments[2].parcelas);

    expect(phoneLayout.visible).toBe(true);
    expect(phoneLayout.bar.colStart).toBe(23);
    expect(phoneLayout.bar.colEnd).toBe(24);
  });

  it("pads six empty months before and after the installment span", () => {
    const installments = [
      {
        ...mouseInstallment,
        id: "short",
        parcelas: [
          { numero: 1, mes: 8, ano: 2026, pago: false },
          { numero: 2, mes: 9, ano: 2026, pago: false },
        ],
      },
    ];

    const range = getTimelineRange(installments, 2026);
    const months = getTimelineMonths(range.startMonth, range.endMonth);

    expect(range.startMonth).toEqual(new Date(2026, 1, 1));
    expect(range.endMonth).toEqual(new Date(2027, 2, 1));
    expect(months).toHaveLength(14);
    expect(months[0]).toMatchObject({ month: 2, year: 2026 });
    expect(months[months.length - 1]).toMatchObject({ month: 3, year: 2027 });
  });
});
