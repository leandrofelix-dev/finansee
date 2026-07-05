import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRouterTestApp, TEST_USER } from "../helpers/http-test-helpers.js";

const getSessionUser = vi.hoisted(() => vi.fn());
const getUserFinancialPeriod = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    period: { start: new Date("2026-06-01"), end: new Date("2026-06-30") },
    label: "Jun/2026",
    paymentKey: { month: 6, year: 2026 },
    startDay: 1,
  })
);
const updateUserFinancialPeriodStartDay = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ financialPeriodStartDay: 10 })
);

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser,
}));

vi.mock("../../src/domain/user/preferences.js", () => ({
  getUserFinancialPeriod,
  updateUserFinancialPeriodStartDay,
}));

import { meRouter } from "../../src/http/routes/v1/me.routes.js";

const app = createRouterTestApp(meRouter, "/api/v1");

beforeEach(() => {
  vi.clearAllMocks();
  getSessionUser.mockResolvedValue(TEST_USER);
});

describe("me routes", () => {
  it("GET /me returns authenticated user", async () => {
    const response = await request(app).get("/api/v1/me");

    expect(response.status).toBe(200);
    expect(response.body.data.email).toBe(TEST_USER.email);
    expect(response.body._links.preferences).toBeDefined();
  });

  it("GET /me returns 401 when unauthenticated", async () => {
    getSessionUser.mockResolvedValue(null);

    const response = await request(app).get("/api/v1/me");

    expect(response.status).toBe(401);
  });

  it("GET /me/preferences returns financial period", async () => {
    const response = await request(app).get("/api/v1/me/preferences");

    expect(response.status).toBe(200);
    expect(response.body.data.financialPeriodStartDay).toBe(1);
    expect(response.body.data.periodLabel).toBe("Jun/2026");
  });

  it("PUT /me/preferences updates start day", async () => {
    const response = await request(app)
      .put("/api/v1/me/preferences")
      .send({ financialPeriodStartDay: 10 });

    expect(response.status).toBe(200);
    expect(updateUserFinancialPeriodStartDay).toHaveBeenCalledWith(TEST_USER.id, 10);
    expect(response.body.data.financialPeriodStartDay).toBe(10);
  });

  it("GET /openapi.json returns spec", async () => {
    const response = await request(app).get("/api/v1/openapi.json");

    expect(response.status).toBe(200);
    expect(response.body.openapi).toBeDefined();
  });
});
