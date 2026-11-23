import { moneyAmount } from "@/lib/money";

export type InstallmentAmountField = "total" | "parcel" | "count";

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

/** Parcela gravada: floor(total / quantidade). A última parcela absorve os centavos. */
export function parcelAmountFromTotal(total: unknown, parcelCount: unknown): number | null {
  const amount = moneyAmount(total);
  const count = parseParcelCount(parcelCount);
  if (amount <= 0 || count === null) {
    return null;
  }
  return Math.floor((amount * 100) / count) / 100;
}

export function totalAmountFromParcel(parcel: unknown, parcelCount: unknown): number | null {
  const amount = moneyAmount(parcel);
  const count = parseParcelCount(parcelCount);
  if (amount <= 0 || count === null) {
    return null;
  }
  return roundMoney(amount * count);
}

export function parcelCountFromTotal(total: unknown, parcel: unknown): number | null {
  const amount = moneyAmount(total);
  const parcelAmount = moneyAmount(parcel);
  if (amount <= 0 || parcelAmount <= 0) {
    return null;
  }
  return Math.max(1, Math.round(amount / parcelAmount));
}

export function installmentAmountsLeaveRemainder(
  total: unknown,
  parcel: unknown,
  parcelCount: unknown
): boolean {
  const amount = moneyAmount(total);
  const parcelAmount = moneyAmount(parcel);
  const count = parseParcelCount(parcelCount);
  if (amount <= 0 || parcelAmount <= 0 || count === null) {
    return false;
  }
  return Math.round(amount * 100) !== Math.round(parcelAmount * count * 100);
}

export function syncInstallmentAmounts(
  fields: { valorTotal: string; valorParcela: string; quantidadeParcelas: string },
  derived: InstallmentAmountField
): { valorTotal: string; valorParcela: string; quantidadeParcelas: string } {
  if (derived === "parcel") {
    const parcel = parcelAmountFromTotal(fields.valorTotal, fields.quantidadeParcelas);
    return {
      valorTotal: fields.valorTotal,
      valorParcela: parcel === null ? fields.valorParcela : String(parcel),
      quantidadeParcelas: fields.quantidadeParcelas,
    };
  }

  if (derived === "count") {
    const count = parcelCountFromTotal(fields.valorTotal, fields.valorParcela);
    return {
      valorTotal: fields.valorTotal,
      valorParcela: fields.valorParcela,
      quantidadeParcelas: count === null ? fields.quantidadeParcelas : String(count),
    };
  }

  const total = totalAmountFromParcel(fields.valorParcela, fields.quantidadeParcelas);
  return {
    valorTotal: total === null ? fields.valorTotal : String(total),
    valorParcela: fields.valorParcela,
    quantidadeParcelas: fields.quantidadeParcelas,
  };
}
