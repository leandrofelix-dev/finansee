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
    categorias: link(apiPath("/categories")),
    cartoes: link(apiPath("/cards")),
    entradas: link(apiPath("/incomes")),
    movimentacoes: link(apiPath("/transactions")),
    despesasFixas: link(apiPath("/fixed-expenses")),
    comprasParceladas: link(apiPath("/installments")),
    faturas: link(apiPath("/invoices")),
    dividas: link(apiPath("/debts")),
    posicoesPatrimoniais: link(apiPath("/patrimony")),
    dashboard: link(apiPath("/dashboard")),
    coastFire: link(apiPath("/retirement/coast-fire")),
    calendar: link(apiPath("/calendar")),
    search: link(apiPath("/search")),
    notificacoes: link(apiPath("/notifications")),
    push: link(apiPath("/push/vapid-public-key")),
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

export function installmentResource(id: string, formaPagamento: string) {
  const links = installmentLinks(id);
  const actions: Action[] = [];

  if (formaPagamento === "DINHEIRO") {
    actions.push({
      name: "mark-payment",
      href: apiPath(`/installments/${id}/payments`),
      method: "PUT",
      fields: [
        { name: "numeroParcela", type: "integer", required: true },
        { name: "pago", type: "boolean", required: true },
      ],
    });
  }

  return { links, actions };
}

export function fixedExpenseResource(id: string, ativo = true) {
  const self = apiPath(`/fixed-expenses/${id}`);
  const links = {
    self: link(self),
    collection: link(apiPath("/fixed-expenses")),
    update: link(self, "PUT"),
    delete: link(self, "DELETE"),
  };
  const actions: Action[] = [];
  if (ativo) {
    actions.push({
      name: "mark-payment",
      href: apiPath(`/fixed-expenses/${id}/payments`),
      method: "PUT",
      fields: [
        { name: "pago", type: "boolean", required: true },
        { name: "mes", type: "integer", required: false },
        { name: "ano", type: "integer", required: false },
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
    update: link(self, "PUT"),
  };
  if (status !== "PAGA") {
    links.delete = link(self, "DELETE");
  }
  return links;
}

export function debtLinks(id?: string, pago = false): Record<string, ReturnType<typeof link>> {
  const collection = apiPath("/debts");
  if (!id) {
    return { self: link(collection), create: link(collection, "POST") };
  }
  const self = apiPath(`/debts/${id}`);
  const links: Record<string, ReturnType<typeof link>> = {
    self: link(self),
    collection: link(collection),
  };
  if (!pago) {
    links.update = link(self, "PUT");
    links.delete = link(self, "DELETE");
  }
  return links;
}

export function patrimonyLinks(id?: string): Record<string, ReturnType<typeof link>> {
  const collection = patrimonyLinksBase();
  if (!id) {
    return collection;
  }
  const self = apiPath(`/patrimony/${id}`);
  return {
    ...collection,
    self: link(self),
    update: link(self, "PUT"),
    delete: link(self, "DELETE"),
  };
}

function patrimonyLinksBase(): Record<string, ReturnType<typeof link>> {
  const collection = apiPath("/patrimony");
  return {
    self: link(collection),
    create: link(collection, "POST"),
    movements: link(apiPath("/patrimony/movements")),
    reserveEvolution: link(apiPath("/patrimony/reserve/evolution")),
  };
}

export function patrimonyMovementLinks(id?: string): Record<string, ReturnType<typeof link>> {
  const collection = apiPath("/patrimony/movements");
  if (!id) {
    return {
      self: link(collection),
      create: link(collection, "POST"),
      reserveEvolution: link(apiPath("/patrimony/reserve/evolution")),
    };
  }

  const self = apiPath(`/patrimony/movements/${id}`);
  return {
    self: link(self),
    collection: link(collection),
    update: link(self, "PUT"),
    delete: link(self, "DELETE"),
    reserveEvolution: link(apiPath("/patrimony/reserve/evolution")),
  };
}

export function searchResultLinks(resource: string, id: string) {
  const map: Record<string, string> = {
    movimentacoes: `/transactions/${id}`,
    transactions: `/transactions/${id}`,
    categorias: `/categories/${id}`,
    categories: `/categories/${id}`,
    entradas: `/incomes/${id}`,
    incomes: `/incomes/${id}`,
    cartoes: `/cards/${id}`,
    cards: `/cards/${id}`,
    despesasFixas: `/fixed-expenses/${id}`,
    fixed: `/fixed-expenses/${id}`,
    fixedExpenses: `/fixed-expenses/${id}`,
    comprasParceladas: `/installments/${id}`,
    installments: `/installments/${id}`,
    faturas: `/invoices/${id}`,
    invoices: `/invoices/${id}`,
    dividas: `/debts/${id}`,
    debts: `/debts/${id}`,
    posicoesPatrimoniais: `/patrimony/${id}`,
    patrimony: `/patrimony/${id}`,
  };
  const path = map[resource];
  return path ? { self: link(apiPath(path)) } : { self: link(apiPath("")) };
}

export function notificationLinks() {
  return {
    self: link(apiPath("/notifications")),
    unreadCount: link(apiPath("/notifications/unread-count")),
    readAll: link(apiPath("/notifications/read-all"), "POST"),
  };
}

export function notificationResource(id: string, state: { lida: boolean; dispensada: boolean }) {
  const self = apiPath(`/notifications/${id}`);
  const links: Record<string, ReturnType<typeof link>> = {
    self: link(self),
    collection: link(apiPath("/notifications")),
  };
  const actions: Action[] = [];

  if (!state.lida && !state.dispensada) {
    actions.push({
      name: "mark-read",
      href: apiPath(`/notifications/${id}/read`),
      method: "PUT",
    });
  }

  if (!state.dispensada) {
    actions.push({
      name: "dismiss",
      href: apiPath(`/notifications/${id}/dismiss`),
      method: "PUT",
    });
  }

  return { links, actions };
}

export function adminUsersLink() {
  return link(apiPath("/admin/users"));
}

export function adminUserResource(id: string, state: { banned: boolean; isSelf: boolean }) {
  const self = apiPath(`/admin/users/${id}`);
  const links: Record<string, ReturnType<typeof link>> = {
    self: link(self),
    collection: link(apiPath("/admin/users")),
  };
  const actions: Action[] = [];

  if (!state.isSelf) {
    links.delete = link(self, "DELETE");
    actions.push({
      name: state.banned ? "unban" : "ban",
      href: apiPath(`/admin/users/${id}/ban`),
      method: "PUT",
      fields: [
        { name: "banned", type: "boolean", required: true },
        { name: "reason", type: "text", required: false },
      ],
    });
  }

  actions.push({
    name: "reset-password",
    href: apiPath(`/admin/users/${id}/reset-password`),
    method: "PUT",
    fields: [{ name: "password", type: "text", required: true }],
  });

  return { links, actions };
}

export const defaultMeta = { locale: "pt-BR", currency: "BRL" };
