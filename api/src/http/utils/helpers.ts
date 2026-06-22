import { Prisma } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";

type AsyncRoute = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

export function asyncHandler(handler: AsyncRoute) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res, next).catch(next);
  };
}

export function toBool(value: unknown) {
  return value === true || value === "true";
}

export function optionalFloat(value: unknown) {
  if (value === undefined || value === "") return null;
  return Number.parseFloat(String(value));
}

export function optionalId(value: unknown) {
  return value ? String(value) : null;
}

export function paramId(value: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function transformForJson(value: unknown): unknown {
  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Prisma.Decimal.isDecimal(value)) {
    return value.toNumber();
  }

  if (Array.isArray(value)) {
    return value.map(transformForJson);
  }

  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
        key,
        transformForJson(entry),
      ])
    );
  }

  return value;
}

export function serialize<T>(value: T): T {
  return transformForJson(value) as T;
}
