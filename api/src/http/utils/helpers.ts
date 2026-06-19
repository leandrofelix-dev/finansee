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

export function serialize<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, current) => (current instanceof Date ? current.toISOString() : current))
  ) as T;
}
