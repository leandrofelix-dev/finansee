import { apiGet, apiGetCollection, hasLink } from "@/lib/api-client";
import type { Link } from "@/types/hateoas";

export type CrudResourceKey =
  | "cards"
  | "categories"
  | "incomes"
  | "fixed"
  | "transactions"
  | "installments"
  | "invoices"
  | "debts";

/** Relação `_links` retornada por `GET /api/v1/me` (ver `api/src/http/hateoas/resources.ts`). */
export const COLLECTION_REL: Record<CrudResourceKey, string> = {
  cards: "cards",
  categories: "categories",
  incomes: "incomes",
  fixed: "fixedExpenses",
  transactions: "transactions",
  installments: "installments",
  invoices: "invoices",
  debts: "debts",
};

export function itemCrudLinks(collectionLinks: Record<string, Link> | undefined, id: string) {
  const base = collectionLinks?.self?.href?.replace(/\/$/, "");
  if (!base) {
    return {} as Record<string, Link>;
  }

  return {
    update: { href: `${base}/${id}`, method: "PUT" as const },
    delete: { href: `${base}/${id}`, method: "DELETE" as const },
  };
}

export function installmentPaymentLink(collectionHref: string | undefined, id: string): Link | null {
  const base = collectionHref?.replace(/\/$/, "");
  if (!base) return null;
  return { href: `${base}/${id}/payments`, method: "PUT" };
}

export function fixedExpensePaymentLink(collectionHref: string | undefined, id: string): Link | null {
  const base = collectionHref?.replace(/\/$/, "");
  if (!base) return null;
  return { href: `${base}/${id}/payments`, method: "PUT" };
}

export function linkWithQuery(link: Link, params: Record<string, string | number>): Link {
  const separator = link.href.includes("?") ? "&" : "?";
  const query = new URLSearchParams(
    Object.entries(params).map(([key, value]) => [key, String(value)])
  ).toString();

  return { ...link, href: `${link.href}${separator}${query}` };
}

export function canItemUpdate(resource: CrudResourceKey, item: Record<string, unknown>) {
  if (resource === "invoices" && item.status === "PAGA") return false;
  if (resource === "debts" && item.isPaid === true) return false;
  return true;
}

export function canItemDelete(resource: CrudResourceKey, item: Record<string, unknown>) {
  if (resource === "invoices" && item.status === "PAGA") return false;
  if (resource === "debts" && item.isPaid === true) return false;
  return true;
}

export function canMarkInstallmentPayment(item: { paymentMethod?: string }) {
  return item.paymentMethod === "CASH";
}

export function canMarkFixedPayment(item: { isActive?: boolean }) {
  return item.isActive !== false;
}

export async function fetchCollection<T>(collectionLink: Link | undefined) {
  if (!collectionLink?.href) {
    return { data: [] as T[], links: {} as Record<string, Link> };
  }

  const response = await apiGetCollection<T>(collectionLink.href);
  return { data: response.data, links: response._links };
}

export async function fetchResource<T>(resourceLink: Link | undefined) {
  if (!resourceLink?.href) {
    return null;
  }

  const response = await apiGet<T>(resourceLink.href);
  return { data: response.data, links: response._links };
}

export function collectionAllowsCreate(links: Record<string, Link> | undefined) {
  return hasLink(links, "create");
}

export function itemAllowsUpdate(
  resource: CrudResourceKey,
  item: Record<string, unknown>,
  collectionLinks: Record<string, Link> | undefined
) {
  if (!canItemUpdate(resource, item)) return false;
  const crud = itemCrudLinks(collectionLinks, String(item.id));
  return hasLink(crud, "update");
}

export function itemAllowsDelete(
  resource: CrudResourceKey,
  item: Record<string, unknown>,
  collectionLinks: Record<string, Link> | undefined
) {
  if (!canItemDelete(resource, item)) return false;
  const crud = itemCrudLinks(collectionLinks, String(item.id));
  return hasLink(crud, "delete");
}
