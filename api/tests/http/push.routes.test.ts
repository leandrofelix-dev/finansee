import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRouterTestApp, TEST_USER } from "../helpers/http-test-helpers.js";

const isPushConfigured = vi.hoisted(() => vi.fn(() => true));
const getVapidPublicKey = vi.hoisted(() => vi.fn(() => "test-public-key"));
const savePushSubscription = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ id: "sub-1", endpoint: "https://push.example/1" })
);
const deletePushSubscription = vi.hoisted(() => vi.fn().mockResolvedValue(true));

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser: vi.fn().mockResolvedValue(TEST_USER),
}));

vi.mock("../../src/domain/push/index.js", () => ({
  isPushConfigured,
  getVapidPublicKey,
  savePushSubscription,
  deletePushSubscription,
}));

import { pushRouter } from "../../src/http/routes/v1/push.routes.js";

const app = createRouterTestApp(pushRouter, "/api/v1/push");

beforeEach(() => {
  vi.clearAllMocks();
  isPushConfigured.mockReturnValue(true);
  getVapidPublicKey.mockReturnValue("test-public-key");
  deletePushSubscription.mockResolvedValue(true);
});

describe("push routes", () => {
  it("GET /vapid-public-key returns public key", async () => {
    const response = await request(app).get("/api/v1/push/vapid-public-key");
    expect(response.status).toBe(200);
    expect(response.body.data.publicKey).toBe("test-public-key");
  });

  it("GET /vapid-public-key returns 503 when not configured", async () => {
    isPushConfigured.mockReturnValue(false);
    const response = await request(app).get("/api/v1/push/vapid-public-key");
    expect(response.status).toBe(503);
  });

  it("POST /subscriptions saves subscription", async () => {
    const response = await request(app).post("/api/v1/push/subscriptions").send({
      endpoint: "https://push.example/1",
      keys: { p256dh: "p256", auth: "auth" },
    });
    expect(response.status).toBe(201);
    expect(savePushSubscription).toHaveBeenCalledWith(
      TEST_USER.id,
      expect.objectContaining({ endpoint: "https://push.example/1" })
    );
  });

  it("DELETE /subscriptions removes subscription", async () => {
    const response = await request(app).delete("/api/v1/push/subscriptions").send({
      endpoint: "https://push.example/1",
    });
    expect(response.status).toBe(200);
    expect(deletePushSubscription).toHaveBeenCalledWith(TEST_USER.id, "https://push.example/1");
  });
});
