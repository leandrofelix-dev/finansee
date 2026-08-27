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
const getUserPreferences = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    financialPeriodStartDay: 1,
    emergencyReserveTargetMonths: 3,
    emergencyReserveMarginPercent: 20,
    accentColor: null,
  })
);
const updateUserPreferences = vi.hoisted(() =>
  vi.fn().mockImplementation((_userId: string, input: Record<string, number | string | null | undefined>) =>
    Promise.resolve({
      financialPeriodStartDay: input.financialPeriodStartDay ?? 1,
      emergencyReserveTargetMonths: input.emergencyReserveTargetMonths ?? 3,
      emergencyReserveMarginPercent: input.emergencyReserveMarginPercent ?? 20,
      accentColor: input.accentColor === undefined ? null : input.accentColor,
    })
  )
);

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser,
}));

vi.mock("../../src/domain/user/preferences.js", () => ({
  getUserFinancialPeriod,
  getUserPreferences,
  updateUserPreferences,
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

  it("GET /me exposes role for regular users", async () => {
    const response = await request(app).get("/api/v1/me");

    expect(response.status).toBe(200);
    expect(response.body.data.role).toBe("user");
    expect(response.body._links.adminUsers).toBeUndefined();
  });

  it("GET /me exposes adminUsers link and omits finance collections for admins", async () => {
    getSessionUser.mockResolvedValue({ ...TEST_USER, role: "admin" });

    const response = await request(app).get("/api/v1/me");

    expect(response.status).toBe(200);
    expect(response.body.data.role).toBe("admin");
    expect(response.body._links.adminUsers).toBeDefined();
    expect(response.body._links.categorias).toBeUndefined();
    expect(response.body._links.preferences).toBeUndefined();
  });

  it("GET /me/preferences returns financial period and reserve target", async () => {
    const response = await request(app).get("/api/v1/me/preferences");

    expect(response.status).toBe(200);
    expect(response.body.data.financialPeriodStartDay).toBe(1);
    expect(response.body.data.emergencyReserveTargetMonths).toBe(3);
    expect(response.body.data.emergencyReserveMarginPercent).toBe(20);
    expect(response.body.data.accentColor).toBeNull();
    expect(response.body.data.periodLabel).toBe("Jun/2026");
  });

  it("PUT /me/preferences updates start day", async () => {
    const response = await request(app)
      .put("/api/v1/me/preferences")
      .send({ financialPeriodStartDay: 10 });

    expect(response.status).toBe(200);
    expect(updateUserPreferences).toHaveBeenCalledWith(TEST_USER.id, {
      financialPeriodStartDay: 10,
      emergencyReserveTargetMonths: undefined,
      emergencyReserveMarginPercent: undefined,
      accentColor: undefined,
    });
    expect(response.body.data.financialPeriodStartDay).toBe(10);
  });

  it("PUT /me/preferences updates emergency reserve target months", async () => {
    const response = await request(app)
      .put("/api/v1/me/preferences")
      .send({ emergencyReserveTargetMonths: 6 });

    expect(response.status).toBe(200);
    expect(updateUserPreferences).toHaveBeenCalledWith(TEST_USER.id, {
      financialPeriodStartDay: undefined,
      emergencyReserveTargetMonths: 6,
      emergencyReserveMarginPercent: undefined,
      accentColor: undefined,
    });
    expect(response.body.data.emergencyReserveTargetMonths).toBe(6);
  });

  it("PUT /me/preferences updates emergency reserve margin percent", async () => {
    const response = await request(app)
      .put("/api/v1/me/preferences")
      .send({ emergencyReserveMarginPercent: 25 });

    expect(response.status).toBe(200);
    expect(updateUserPreferences).toHaveBeenCalledWith(TEST_USER.id, {
      financialPeriodStartDay: undefined,
      emergencyReserveTargetMonths: undefined,
      emergencyReserveMarginPercent: 25,
      accentColor: undefined,
    });
    expect(response.body.data.emergencyReserveMarginPercent).toBe(25);
  });

  it("PUT /me/preferences updates accent color", async () => {
    const response = await request(app)
      .put("/api/v1/me/preferences")
      .send({ accentColor: "#1E9BFF" });

    expect(response.status).toBe(200);
    expect(updateUserPreferences).toHaveBeenCalledWith(TEST_USER.id, {
      financialPeriodStartDay: undefined,
      emergencyReserveTargetMonths: undefined,
      emergencyReserveMarginPercent: undefined,
      accentColor: "#1E9BFF",
    });
    expect(response.body.data.accentColor).toBe("#1E9BFF");
  });

  it("GET /openapi.json returns spec", async () => {
    const response = await request(app).get("/api/v1/openapi.json");

    expect(response.status).toBe(200);
    expect(response.body.openapi).toBeDefined();
  });
});
