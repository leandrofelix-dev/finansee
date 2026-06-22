import type { Request } from "express";

export function getQueryString(req: Request, key: string) {
  const value = req.query[key];
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  return String(value).trim();
}

export function getQueryStringList(req: Request, key: string) {
  const value = getQueryString(req, key);
  if (!value) {
    return undefined;
  }

  const items = value.split(",").map((item) => item.trim()).filter(Boolean);
  return items.length ? items : undefined;
}

export function categoryIdFilter(categoryIds?: string[]) {
  if (!categoryIds?.length) {
    return {};
  }

  return { categoriaId: { in: categoryIds } };
}

export function textContains(value: string) {
  return { contains: value, mode: "insensitive" as const };
}
