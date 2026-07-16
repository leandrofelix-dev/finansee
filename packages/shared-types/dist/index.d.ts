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
export declare const TipoRecorrencia: {
    readonly NENHUMA: "NENHUMA";
    readonly SEMANAL: "SEMANAL";
    readonly QUINZENAL: "QUINZENAL";
    readonly MENSAL: "MENSAL";
    readonly ANUAL: "ANUAL";
};
export type TipoRecorrencia = (typeof TipoRecorrencia)[keyof typeof TipoRecorrencia];
export declare const FormaPagamento: {
    readonly DINHEIRO: "DINHEIRO";
    readonly CARTAO: "CARTAO";
};
export type FormaPagamento = (typeof FormaPagamento)[keyof typeof FormaPagamento];
export declare const TipoMovimentacao: {
    readonly ENTRADA: "ENTRADA";
    readonly SAIDA: "SAIDA";
};
export type TipoMovimentacao = (typeof TipoMovimentacao)[keyof typeof TipoMovimentacao];
export declare const StatusFatura: {
    readonly ABERTA: "ABERTA";
    readonly FECHADA: "FECHADA";
    readonly PAGA: "PAGA";
};
export type StatusFatura = (typeof StatusFatura)[keyof typeof StatusFatura];
export declare const TipoNotificacao: {
    readonly PAGAMENTO: "PAGAMENTO";
    readonly RECEBIMENTO: "RECEBIMENTO";
};
export type TipoNotificacao = (typeof TipoNotificacao)[keyof typeof TipoNotificacao];
export declare const MomentoNotificacao: {
    readonly ANTECIPADO: "ANTECIPADO";
    readonly NO_DIA: "NO_DIA";
};
export type MomentoNotificacao = (typeof MomentoNotificacao)[keyof typeof MomentoNotificacao];
export declare const TipoPatrimonio: {
    readonly RESERVA_EMERGENCIA: "RESERVA_EMERGENCIA";
    readonly OUTRO_INVESTIMENTO: "OUTRO_INVESTIMENTO";
};
export type TipoPatrimonio = (typeof TipoPatrimonio)[keyof typeof TipoPatrimonio];
export type CrudResourceKey = "cards" | "categories" | "incomes" | "fixed" | "transactions" | "installments" | "invoices" | "debts" | "patrimony";
/** Rel do link admin exposto em `GET /api/v1/me` para contas com role admin. */
export declare const ADMIN_USERS_REL = "adminUsers";
/** Relação `_links` retornada por `GET /api/v1/me` (ver `api/src/http/hateoas/resources.ts`). */
export declare const COLLECTION_REL: Record<CrudResourceKey, string>;
export * from "./api-schemas.js";
export * from "./billing-cycle.js";
export * from "./form-rules.js";
//# sourceMappingURL=index.d.ts.map