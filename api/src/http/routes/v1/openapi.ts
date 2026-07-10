import { API } from "../../hateoas/resources.js";
import { openapiSchemas } from "./openapi-schemas.js";

export const openapiSpec = {
  openapi: "3.1.0",
  info: {
    title: "Finances API",
    version: "1.0.0",
    description: "API REST com HATEOAS para finanças pessoais. Regras de negócio documentadas em docs/BUSINESS-RULES.md.",
  },
  servers: [{ url: API }],
  tags: [
    { name: "Auth" },
    { name: "Categories" },
    { name: "Cards" },
    { name: "Incomes" },
    { name: "Transactions" },
    { name: "FixedExpenses" },
    { name: "Installments" },
    { name: "Invoices" },
    { name: "Debts" },
    { name: "Notifications" },
    { name: "Aggregates" },
    { name: "Upload" },
  ],
  paths: {
    "/": { get: { tags: ["Aggregates"], summary: "API root (HATEOAS discovery)" } },
    "/health": { get: { tags: ["Aggregates"], summary: "Health check" } },
    "/me": { get: { tags: ["Auth"], summary: "Authenticated user + discovery links" } },
    "/auth/{path}": { get: { tags: ["Auth"], summary: "better-auth endpoints" }, post: { tags: ["Auth"] } },
    "/categories": {
      get: { tags: ["Categories"], summary: "List categories" },
      post: { tags: ["Categories"], summary: "Create category" },
    },
    "/categories/{id}": {
      put: { tags: ["Categories"], summary: "Update category" },
      delete: { tags: ["Categories"], summary: "Delete category" },
    },
    "/cards": {
      get: { tags: ["Cards"], summary: "List cards" },
      post: { tags: ["Cards"], summary: "Create card" },
    },
    "/cards/{id}": {
      put: { tags: ["Cards"], summary: "Update card" },
      delete: { tags: ["Cards"], summary: "Delete card" },
    },
    "/incomes": {
      get: { tags: ["Incomes"], summary: "List incomes" },
      post: { tags: ["Incomes"], summary: "Create income" },
    },
    "/incomes/{id}": {
      put: { tags: ["Incomes"], summary: "Update income" },
      delete: { tags: ["Incomes"], summary: "Delete income" },
    },
    "/transactions": {
      get: { tags: ["Transactions"], summary: "List transactions" },
      post: { tags: ["Transactions"], summary: "Create transaction" },
    },
    "/transactions/{id}": {
      put: { tags: ["Transactions"], summary: "Update transaction" },
      delete: { tags: ["Transactions"], summary: "Delete transaction" },
    },
    "/fixed-expenses": {
      get: { tags: ["FixedExpenses"], summary: "List fixed expenses" },
      post: { tags: ["FixedExpenses"], summary: "Create fixed expense" },
    },
    "/fixed-expenses/{id}": {
      put: { tags: ["FixedExpenses"], summary: "Update fixed expense" },
      delete: { tags: ["FixedExpenses"], summary: "Delete fixed expense" },
    },
    "/fixed-expenses/{id}/payments": {
      put: { tags: ["FixedExpenses"], summary: "Mark fixed expense payment for month" },
    },
    "/installments": {
      get: { tags: ["Installments"], summary: "List installments" },
      post: { tags: ["Installments"], summary: "Create installment (+ first transaction)" },
    },
    "/installments/{id}": {
      put: { tags: ["Installments"], summary: "Update installment" },
      delete: { tags: ["Installments"], summary: "Delete installment" },
    },
    "/installments/{id}/payments": {
      put: { tags: ["Installments"], summary: "Mark cash installment parcel as paid or pending" },
    },
    "/invoices": {
      get: { tags: ["Invoices"], summary: "List invoices" },
      post: { tags: ["Invoices"], summary: "Upsert invoice" },
    },
    "/invoices/{id}": {
      put: { tags: ["Invoices"], summary: "Update invoice" },
      delete: { tags: ["Invoices"], summary: "Delete invoice" },
    },
    "/debts": {
      get: { tags: ["Debts"], summary: "List debts" },
      post: { tags: ["Debts"], summary: "Create debt" },
    },
    "/debts/{id}": {
      put: { tags: ["Debts"], summary: "Update debt" },
      delete: { tags: ["Debts"], summary: "Delete debt" },
    },
    "/notifications": {
      get: {
        tags: ["Notifications"],
        summary: "Sync + list notifications",
        parameters: [{ name: "unreadOnly", in: "query", schema: { type: "boolean" } }],
      },
    },
    "/notifications/unread-count": {
      get: { tags: ["Notifications"], summary: "Unread notification count (syncs first)" },
    },
    "/notifications/read-all": {
      post: { tags: ["Notifications"], summary: "Mark all active notifications as read" },
    },
    "/notifications/{id}/read": {
      put: { tags: ["Notifications"], summary: "Mark notification as read" },
    },
    "/notifications/{id}/dismiss": {
      put: { tags: ["Notifications"], summary: "Dismiss notification" },
    },
    "/push/vapid-public-key": {
      get: { tags: ["Notifications"], summary: "VAPID public key for Web Push" },
    },
    "/push/subscriptions": {
      post: { tags: ["Notifications"], summary: "Register Web Push subscription" },
      delete: { tags: ["Notifications"], summary: "Remove Web Push subscription" },
    },
    "/dashboard": { get: { tags: ["Aggregates"], summary: "Financial snapshot + cashflow" } },
    "/calendar": { get: { tags: ["Aggregates"], summary: "Calendar month", parameters: [{ name: "year", in: "query" }, { name: "month", in: "query" }] } },
    "/search": { get: { tags: ["Aggregates"], summary: "Global search", parameters: [{ name: "q", in: "query" }] } },
    "/upload": { post: { tags: ["Upload"], summary: "Upload file (multipart field: file)" } },
  },
  components: {
    schemas: openapiSchemas,
    securitySchemes: {
      cookieAuth: { type: "apiKey", in: "cookie", name: "better-auth.session_token" },
    },
  },
  security: [{ cookieAuth: [] }],
};
