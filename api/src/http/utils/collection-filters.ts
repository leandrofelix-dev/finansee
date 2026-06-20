import type { Request } from "express";

export function getQueryString(req: Request, key: string) {
  const value = req.query[key];
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  return String(value).trim();
}

export function textContains(value: string) {
  return { contains: value, mode: "insensitive" as const };
}
