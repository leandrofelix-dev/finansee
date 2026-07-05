import express, { type Router } from "express";
import { errorHandler } from "../../src/http/middleware/error-handler.js";

export const TEST_USER = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "test@example.com",
  name: "Test User",
  image: null,
  emailVerified: true,
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
};

export const TEST_CARD_ID = "22222222-2222-4222-8222-222222222222";
export const TEST_CATEGORY_ID = "33333333-3333-4333-8333-333333333333";
export const TEST_INVOICE_ID = "44444444-4444-4444-8444-444444444444";
export const TEST_DEBT_ID = "55555555-5555-4555-8555-555555555555";
export const TEST_INSTALLMENT_ID = "66666666-6666-4666-8666-666666666666";
export const TEST_INCOME_ID = "77777777-7777-4777-8777-777777777777";
export const TEST_TRANSACTION_ID = "88888888-8888-4888-8888-888888888888";
export const TEST_FIXED_EXPENSE_ID = "99999999-9999-4999-8999-999999999999";
export const TEST_PATRIMONY_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

export function createRouterTestApp(router: Router, basePath: string) {
  const app = express();
  app.use(express.json());
  app.use(basePath, router);
  app.use(errorHandler);
  return app;
}
