export const TipoRecorrencia = {
    NENHUMA: "NENHUMA",
    SEMANAL: "SEMANAL",
    QUINZENAL: "QUINZENAL",
    MENSAL: "MENSAL",
    ANUAL: "ANUAL",
};
export const FormaPagamento = {
    DINHEIRO: "DINHEIRO",
    CARTAO: "CARTAO",
};
export const TipoMovimentacao = {
    ENTRADA: "ENTRADA",
    SAIDA: "SAIDA",
};
export const StatusFatura = {
    ABERTA: "ABERTA",
    FECHADA: "FECHADA",
    PAGA: "PAGA",
};
export const TipoNotificacao = {
    PAGAMENTO: "PAGAMENTO",
    RECEBIMENTO: "RECEBIMENTO",
};
export const MomentoNotificacao = {
    ANTECIPADO: "ANTECIPADO",
    NO_DIA: "NO_DIA",
};
export const TipoPatrimonio = {
    RESERVA_EMERGENCIA: "RESERVA_EMERGENCIA",
    OUTRO_INVESTIMENTO: "OUTRO_INVESTIMENTO",
};
/** Rel do link admin exposto em `GET /api/v1/me` para contas com role admin. */
export const ADMIN_USERS_REL = "adminUsers";
/** Relação `_links` retornada por `GET /api/v1/me` (ver `api/src/http/hateoas/resources.ts`). */
export const COLLECTION_REL = {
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
