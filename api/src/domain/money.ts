import { Prisma } from "@prisma/client";
import type { Decimal } from "@prisma/client/runtime/library";

export function toMoneyDecimal(value: number | string): Prisma.Decimal {
  return new Prisma.Decimal(value).toDecimalPlaces(2);
}

export function moneyAmount(value: Decimal | Prisma.Decimal | number | null | undefined): number {
  if (value === null || value === undefined) {
    return 0;
  }
  if (typeof value === "number") {
    return value;
  }
  return Number(value);
}
