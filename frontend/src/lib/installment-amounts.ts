import { moneyAmount } from "@/lib/money";

export type InstallmentAmountDriver = "total" | "parcel";

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function parseParcelCount(value: unknown): number | null {
  const count = Number.parseInt(String(value), 10);
  if (!Number.isInteger(count) || count < 1) {
    return null;
  }
  return count;
}

export function parcelAmountFromTotal(total: unknown, parcelCount: unknown): number | null {
  const amount = moneyAmount(total);
  const count = parseParcelCount(parcelCount);
  if (amount <= 0 || count === null) {
    return null;
  }
  return roundMoney(amount / count);
}

export function totalAmountFromParcel(parcel: unknown, parcelCount: unknown): number | null {
  const amount = moneyAmount(parcel);
  const count = parseParcelCount(parcelCount);
  if (amount <= 0 || count === null) {
    return null;
  }
  return roundMoney(amount * count);
}

export function syncInstallmentAmounts(
  fields: { valorTotal: string; valorParcela: string; quantidadeParcelas: string },
  driver: InstallmentAmountDriver
): { valorTotal: string; valorParcela: string } {
  if (driver === "total") {
    const parcel = parcelAmountFromTotal(fields.valorTotal, fields.quantidadeParcelas);
    return {
      valorTotal: fields.valorTotal,
      valorParcela: parcel === null ? fields.valorParcela : String(parcel),
    };
  }

  const total = totalAmountFromParcel(fields.valorParcela, fields.quantidadeParcelas);
  return {
    valorTotal: total === null ? fields.valorTotal : String(total),
    valorParcela: fields.valorParcela,
  };
}
