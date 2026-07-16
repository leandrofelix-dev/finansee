export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type Link = {
  href: string;
  method?: HttpMethod;
};

export type ActionField = {
  name: string;
  type: string;
  required?: boolean;
  enum?: string[];
};

export type Action = {
  name: string;
  href: string;
  method: HttpMethod;
  fields?: ActionField[];
};

export type ResourceResponse<T> = {
  data: T;
  _links: Record<string, Link>;
  _actions?: Action[];
  _meta?: Record<string, unknown>;
};

export type CollectionResponse<T> = {
  data: T[];
  _links: Record<string, Link>;
  _meta?: Record<string, unknown>;
};

/** @deprecated Use ResourceResponse */
export type HateoasResponse<T> = ResourceResponse<T>;

/** @deprecated Use CollectionResponse */
export type HateoasCollectionResponse<T> = CollectionResponse<T>;

export const TipoRecorrencia = {
  NENHUMA: "NENHUMA",
  SEMANAL: "SEMANAL",
  QUINZENAL: "QUINZENAL",
  MENSAL: "MENSAL",
  ANUAL: "ANUAL",
} as const;

export type TipoRecorrencia = (typeof TipoRecorrencia)[keyof typeof TipoRecorrencia];

export const FormaPagamento = {
  DINHEIRO: "DINHEIRO",
  CARTAO: "CARTAO",
} as const;

export type FormaPagamento = (typeof FormaPagamento)[keyof typeof FormaPagamento];

export const TipoMovimentacao = {
  ENTRADA: "ENTRADA",
  SAIDA: "SAIDA",
} as const;

export type TipoMovimentacao = (typeof TipoMovimentacao)[keyof typeof TipoMovimentacao];

export const StatusFatura = {
  ABERTA: "ABERTA",
  FECHADA: "FECHADA",
  PAGA: "PAGA",
} as const;

export type StatusFatura = (typeof StatusFatura)[keyof typeof StatusFatura];

export const TipoNotificacao = {
  PAGAMENTO: "PAGAMENTO",
  RECEBIMENTO: "RECEBIMENTO",
} as const;

export type TipoNotificacao = (typeof TipoNotificacao)[keyof typeof TipoNotificacao];

export const MomentoNotificacao = {
  ANTECIPADO: "ANTECIPADO",
  NO_DIA: "NO_DIA",
} as const;

export type MomentoNotificacao = (typeof MomentoNotificacao)[keyof typeof MomentoNotificacao];

export const TipoPatrimonio = {
  RESERVA_EMERGENCIA: "RESERVA_EMERGENCIA",
  OUTRO_INVESTIMENTO: "OUTRO_INVESTIMENTO",
} as const;

export type TipoPatrimonio = (typeof TipoPatrimonio)[keyof typeof TipoPatrimonio];

export type CrudResourceKey =
  | "cards"
  | "categories"
  | "incomes"
  | "fixed"
  | "transactions"
  | "installments"
  | "invoices"
  | "debts"
  | "patrimony";

/** Rel do link admin exposto em `GET /api/v1/me` para contas com role admin. */
export const ADMIN_USERS_REL = "adminUsers";

/** Relação `_links` retornada por `GET /api/v1/me` (ver `api/src/http/hateoas/resources.ts`). */
export const COLLECTION_REL: Record<CrudResourceKey, string> = {
  cards: "cartoes",
  categories: "categorias",
  incomes: "entradas",
  fixed: "despesasFixas",
  transactions: "movimentacoes",
  installments: "comprasParceladas",
  invoices: "faturas",
  debts: "dividas",
  patrimony: "posicoesPatrimoniais",
};

export * from "./api-schemas.js";
export * from "./billing-cycle.js";
export * from "./form-rules.js";
