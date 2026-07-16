import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRouterTestApp, TEST_USER } from "../helpers/http-test-helpers.js";

const ADMIN_USER = {
  ...TEST_USER,
  id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  email: "admin@example.com",
  name: "Admin",
  role: "admin",
  banned: false,
  banExpires: null,
};

const TARGET_ID = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";

const getSessionUser = vi.hoisted(() => vi.fn());
const listUsers = vi.hoisted(() => vi.fn());
const getUserById = vi.hoisted(() => vi.fn());
const deleteUserCascade = vi.hoisted(() => vi.fn());
const setBan = vi.hoisted(() => vi.fn());
const resetPassword = vi.hoisted(() => vi.fn());

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser,
}));

vi.mock("../../src/domain/admin/users.js", () => ({
  listUsers,
  getUserById,
  deleteUserCascade,
  setBan,
  resetPassword,
}));

import { adminUsersRouter } from "../../src/http/routes/v1/admin-users.routes.js";

const app = createRouterTestApp(adminUsersRouter, "/api/v1/admin/users");

const targetRecord = {
  id: TARGET_ID,
  name: "Regular User",
  email: "user@example.com",
  image: null,
  role: "user",
  banned: false,
  banReason: null,
  banExpires: null,
  createdAt: new Date("2026-01-01"),
};

beforeEach(() => {
  vi.clearAllMocks();
  getSessionUser.mockResolvedValue(ADMIN_USER);
});

describe("admin users routes", () => {
  it("returns 403 for authenticated non-admin", async () => {
    getSessionUser.mockResolvedValue({ ...TEST_USER, role: "user", banned: false });

    const response = await request(app).get("/api/v1/admin/users");

    expect(response.status).toBe(403);
    expect(listUsers).not.toHaveBeenCalled();
  });

  it("returns 403 for banned user before reaching admin check", async () => {
    getSessionUser.mockResolvedValue({ ...ADMIN_USER, banned: true, banExpires: null });

    const response = await request(app).get("/api/v1/admin/users");

    expect(response.status).toBe(403);
  });

  it("returns 401 when unauthenticated", async () => {
    getSessionUser.mockResolvedValue(null);

    const response = await request(app).get("/api/v1/admin/users");

    expect(response.status).toBe(401);
  });

  it("lists users with pagination meta and per-item actions for admin", async () => {
    listUsers.mockResolvedValue({ items: [targetRecord], total: 1 });

    const response = await request(app).get("/api/v1/admin/users?page=1&pageSize=20&q=user");

    expect(response.status).toBe(200);
    expect(listUsers).toHaveBeenCalledWith({ q: "user", skip: 0, take: 20 });
    expect(response.body.data).toHaveLength(1);
    expect(response.body._meta.total).toBe(1);
    expect(response.body._meta.totalPages).toBe(1);
    const item = response.body.data[0];
    expect(item._links.delete).toBeDefined();
    expect(item._actions.map((action: { name: string }) => action.name)).toContain("ban");
    expect(item._actions.map((action: { name: string }) => action.name)).toContain("reset-password");
  });

  it("omits destructive actions for the admin's own row", async () => {
    listUsers.mockResolvedValue({
      items: [{ ...targetRecord, id: ADMIN_USER.id, role: "admin" }],
      total: 1,
    });

    const response = await request(app).get("/api/v1/admin/users");

    const item = response.body.data[0];
    expect(item._links.delete).toBeUndefined();
    expect(item._actions.map((action: { name: string }) => action.name)).not.toContain("ban");
    expect(item._actions.map((action: { name: string }) => action.name)).toContain("reset-password");
  });

  it("bans a user via PUT /:id/ban", async () => {
    getUserById.mockResolvedValue(targetRecord);
    setBan.mockResolvedValue({ ...targetRecord, banned: true, banReason: "abuse" });

    const response = await request(app)
      .put(`/api/v1/admin/users/${TARGET_ID}/ban`)
      .send({ banned: true, reason: "abuse" });

    expect(response.status).toBe(200);
    expect(setBan).toHaveBeenCalledWith(TARGET_ID, { banned: true, reason: "abuse" });
    expect(response.body.data.banned).toBe(true);
  });

  it("prevents admin from banning itself", async () => {
    const response = await request(app)
      .put(`/api/v1/admin/users/${ADMIN_USER.id}/ban`)
      .send({ banned: true });

    expect(response.status).toBe(400);
    expect(setBan).not.toHaveBeenCalled();
  });

  it("resets a password via PUT /:id/reset-password", async () => {
    getUserById.mockResolvedValue(targetRecord);
    resetPassword.mockResolvedValue({ updated: true });

    const response = await request(app)
      .put(`/api/v1/admin/users/${TARGET_ID}/reset-password`)
      .send({ password: "supersecret" });

    expect(response.status).toBe(200);
    expect(resetPassword).toHaveBeenCalledWith(TARGET_ID, "supersecret");
  });

  it("returns 400 when resetting password of user without credential login", async () => {
    getUserById.mockResolvedValue(targetRecord);
    resetPassword.mockResolvedValue({ updated: false });

    const response = await request(app)
      .put(`/api/v1/admin/users/${TARGET_ID}/reset-password`)
      .send({ password: "supersecret" });

    expect(response.status).toBe(400);
  });

  it("validates password minimum length", async () => {
    getUserById.mockResolvedValue(targetRecord);

    const response = await request(app)
      .put(`/api/v1/admin/users/${TARGET_ID}/reset-password`)
      .send({ password: "short" });

    expect(response.status).toBe(400);
    expect(resetPassword).not.toHaveBeenCalled();
  });

  it("deletes a user via DELETE /:id", async () => {
    getUserById.mockResolvedValue(targetRecord);
    deleteUserCascade.mockResolvedValue(undefined);

    const response = await request(app).delete(`/api/v1/admin/users/${TARGET_ID}`);

    expect(response.status).toBe(200);
    expect(deleteUserCascade).toHaveBeenCalledWith(TARGET_ID);
  });

  it("prevents admin from deleting itself", async () => {
    const response = await request(app).delete(`/api/v1/admin/users/${ADMIN_USER.id}`);

    expect(response.status).toBe(400);
    expect(deleteUserCascade).not.toHaveBeenCalled();
  });
});
