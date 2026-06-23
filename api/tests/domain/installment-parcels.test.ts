import { describe, expect, it } from "vitest";
import {
  buildInstallmentParcels,
  countPaidParcels,
  installmentIsFinished,
  invoiceMonthForInstallmentNumber,
  presentParcelsFromStored,
} from "../../src/domain/installment/index.js";

describe("buildInstallmentParcels", () => {
  it("maps cash payments from stored records", () => {
    const parcels = buildInstallmentParcels(
      {
        formaPagamento: "DINHEIRO",
        cartaoId: null,
        dataInicio: new Date(2026, 0, 10),
        parcelaInicial: 1,
        quantidadeParcelas: 3,
      },
      [
        { numeroParcela: 1, pago: true },
        { numeroParcela: 2, pago: false },
      ],
      []
    );

    expect(parcels).toHaveLength(3);
    expect(parcels[0]?.pago).toBe(true);
    expect(parcels[1]?.pago).toBe(false);
    expect(parcels[2]?.pago).toBe(false);
    expect(countPaidParcels(parcels)).toBe(1);
    expect(installmentIsFinished(parcels)).toBe(false);
  });

  it("derives card parcel status from paid invoices using closing day", () => {
    const parcels = buildInstallmentParcels(
      {
        formaPagamento: "CARTAO",
        cartaoId: "card-1",
        cartao: { diaFechamento: 15 },
        dataInicio: new Date(2026, 2, 15),
        parcelaInicial: 1,
        quantidadeParcelas: 3,
      },
      [],
      [
        { id: "inv-1", cartaoId: "card-1", mes: 3, ano: 2026, status: "PAGA" },
        { id: "inv-2", cartaoId: "card-1", mes: 4, ano: 2026, status: "ABERTA" },
      ]
    );

    expect(parcels[0]).toMatchObject({ numero: 1, pago: true, faturaCartaoId: "inv-1" });
    expect(parcels[1]).toMatchObject({ numero: 2, pago: false, faturaCartaoId: "inv-2" });
    expect(parcels[2]?.pago).toBe(false);
    expect(parcels[2]?.faturaCartaoId).toBeNull();
  });

  it("maps post-closing charges to the next invoice month", () => {
    const installment = {
      formaPagamento: "CARTAO" as const,
      cartaoId: "card-1",
      cartao: { diaFechamento: 5 },
      dataInicio: new Date(2026, 5, 15),
      parcelaInicial: 1,
      quantidadeParcelas: 2,
    };

    expect(invoiceMonthForInstallmentNumber(installment, 1)).toEqual({ mes: 7, ano: 2026 });
    expect(invoiceMonthForInstallmentNumber(installment, 2)).toEqual({ mes: 8, ano: 2026 });
  });
});

describe("presentParcelsFromStored", () => {
  it("sorts stored parcels by installment number", () => {
    const parcels = presentParcelsFromStored(
      [
        {
          numero: 3,
          pago: false,
          dataCobranca: new Date(2026, 7, 10),
          faturaCartaoId: null,
        },
        {
          numero: 1,
          pago: true,
          dataCobranca: new Date(2026, 5, 10),
          faturaCartaoId: null,
        },
        {
          numero: 2,
          pago: false,
          dataCobranca: new Date(2026, 6, 10),
          faturaCartaoId: null,
        },
      ],
      []
    );

    expect(parcels.map((parcel) => parcel.numero)).toEqual([1, 2, 3]);
  });

  it("uses invoice month from linked fatura when presenting stored parcels (RN-152)", () => {
    const parcels = presentParcelsFromStored(
      [
        {
          numero: 1,
          pago: false,
          dataCobranca: new Date(2026, 0, 28),
          faturaCartaoId: "inv-feb",
        },
      ],
      [{ id: "inv-feb", cartaoId: "card-1", mes: 2, ano: 2026, status: "ABERTA" }],
      {
        formaPagamento: "CARTAO",
        cartaoId: "card-1",
        cartao: { diaFechamento: 5 },
        dataInicio: new Date(2026, 0, 28),
        parcelaInicial: 1,
        quantidadeParcelas: 3,
      }
    );

    expect(parcels[0]).toMatchObject({ mes: 2, ano: 2026, faturaCartaoId: "inv-feb" });
  });
});

describe("invoiceMonthForInstallmentNumber", () => {
  it("offsets cash by calendar month of charge", () => {
    const installment = {
      formaPagamento: "DINHEIRO" as const,
      cartaoId: null,
      dataInicio: new Date(2026, 2, 15),
      parcelaInicial: 2,
      quantidadeParcelas: 6,
    };

    expect(invoiceMonthForInstallmentNumber(installment, 1)).toEqual({ mes: 2, ano: 2026 });
    expect(invoiceMonthForInstallmentNumber(installment, 2)).toEqual({ mes: 3, ano: 2026 });
  });
});
