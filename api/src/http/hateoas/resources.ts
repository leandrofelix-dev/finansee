import type { Action } from "./types.js";
import { link } from "./types.js";

export const API = "/api/v1";

export function apiPath(path: string) {
  return `${API}${path.startsWith("/") ? path : `/${path}`}`;
}

export function rootLinks(): Record<string, ReturnType<typeof link>> {
  return {
    self: link(apiPath("")),
    health: link(apiPath("/health")),
    me: link(apiPath("/me")),
    documentation: link(apiPath("/openapi.json")),
    auth: link(apiPath("/auth")),
    categories: link(apiPath("/categories")),
    cards: link(apiPath("/cards")),
    incomes: link(apiPath("/incomes")),
    transactions: link(apiPath("/transactions")),
    fixedExpenses: link(apiPath("/fixed-expenses")),
    installments: link(apiPath("/installments")),
    invoices: link(apiPath("/invoices")),
    debts: link(apiPath("/debts")),
    dashboard: link(apiPath("/dashboard")),
    calendar: link(apiPath("/calendar")),
    projections: link(apiPath("/projections")),
    search: link(apiPath("/search")),
    upload: link(apiPath("/upload"), "POST"),
  };
}

function crudLinks(base: string, id?: string): Record<string, ReturnType<typeof link>> {
  const collection = apiPath(base);
  if (!id) {
    return {
      self: link(collection),
      create: link(collection, "POST"),
    };
  }
  const self = apiPath(`${base}/${id}`);
  return {
    self: link(self),
    collection: link(collection),
    update: link(self, "PUT"),
    delete: link(self, "DELETE"),
  };
}

export function categoryLinks(id?: string): Record<string, ReturnType<typeof link>> {
  return crudLinks("/categories", id);
}

export function cardLinks(id?: string): Record<string, ReturnType<typeof link>> {
  return crudLinks("/cards", id);
}

export function incomeLinks(id?: string): Record<string, ReturnType<typeof link>> {
  return crudLinks("/incomes", id);
}

export function transactionLinks(id?: string): Record<string, ReturnType<typeof link>> {
  return crudLinks("/transactions", id);
}

export function installmentLinks(id?: string): Record<string, ReturnType<typeof link>> {
  return crudLinks("/installments", id);
}

export function installmentResource(id: string, paymentMethod: string) {
  const links = installmentLinks(id);
  const actions: Action[] = [];

  if (paymentMethod === "CASH") {
    actions.push({
      name: "mark-payment",
      href: apiPath(`/installments/${id}/payments`),
      method: "PUT",
      fields: [
        { name: "installmentNumber", type: "integer", required: true },
        { name: "isPaid", type: "boolean", required: true },
      ],
    });
  }

  return { links, actions };
}

export function fixedExpenseResource(id: string, isActive = true) {
  const self = apiPath(`/fixed-expenses/${id}`);
  const links = {
    self: link(self),
    collection: link(apiPath("/fixed-expenses")),
    update: link(self, "PUT"),
    delete: link(self, "DELETE"),
  };
  const actions: Action[] = [];
  if (isActive) {
    actions.push({
      name: "mark-payment",
      href: apiPath(`/fixed-expenses/${id}/payments`),
      method: "PUT",
      fields: [
        { name: "isPaid", type: "boolean", required: true },
        { name: "month", type: "integer", required: false },
        { name: "year", type: "integer", required: false },
      ],
    });
  }
  return { links, actions };
}

export function fixedExpenseLinks(id?: string): Record<string, ReturnType<typeof link>> {
  return crudLinks("/fixed-expenses", id);
}

export function invoiceLinks(id?: string, status?: string): Record<string, ReturnType<typeof link>> {
  const collection = apiPath("/invoices");
  if (!id) {
    return { self: link(collection), create: link(collection, "POST") };
  }
  const self = apiPath(`/invoices/${id}`);
  const links: Record<string, ReturnType<typeof link>> = {
    self: link(self),
    collection: link(collection),
  };
  if (status !== "PAGA") {
    links.update = link(self, "PUT");
    links.delete = link(self, "DELETE");
  }
  return links;
}

export function debtLinks(id?: string, isPaid = false): Record<string, ReturnType<typeof link>> {
  const collection = apiPath("/debts");
  if (!id) {
    return { self: link(collection), create: link(collection, "POST") };
  }
  const self = apiPath(`/debts/${id}`);
  const links: Record<string, ReturnType<typeof link>> = {
    self: link(self),
    collection: link(collection),
  };
  if (!isPaid) {
    links.update = link(self, "PUT");
    links.delete = link(self, "DELETE");
  }
  return links;
}

export function searchResultLinks(resource: string, id: string) {
  const map: Record<string, string> = {
    transactions: `/transactions/${id}`,
    categories: `/categories/${id}`,
    incomes: `/incomes/${id}`,
    cards: `/cards/${id}`,
    fixed: `/fixed-expenses/${id}`,
    installments: `/installments/${id}`,
    invoices: `/invoices/${id}`,
    debts: `/debts/${id}`,
  };
  const path = map[resource];
  return path ? { self: link(apiPath(path)) } : { self: link(apiPath("")) };
}

export const defaultMeta = { locale: "pt-BR", currency: "BRL" };
