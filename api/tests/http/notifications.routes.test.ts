import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRouterTestApp, TEST_USER } from "../helpers/http-test-helpers.js";

const NOTIFICATION_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const listNotifications = vi.hoisted(() => vi.fn());
const countUnreadNotifications = vi.hoisted(() => vi.fn());
const markNotificationRead = vi.hoisted(() => vi.fn());
const markAllNotificationsRead = vi.hoisted(() => vi.fn());
const dismissNotification = vi.hoisted(() => vi.fn());

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser: vi.fn().mockResolvedValue(TEST_USER),
}));

vi.mock("../../src/domain/notification/index.js", () => ({
  listNotifications,
  countUnreadNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  dismissNotification,
}));

import { notificationsRouter } from "../../src/http/routes/v1/notifications.routes.js";

const app = createRouterTestApp(notificationsRouter, "/api/v1/notifications");

const notificationRecord = {
  id: NOTIFICATION_ID,
  usuarioId: TEST_USER.id,
  tipo: "PAGAMENTO" as const,
  momento: "NO_DIA" as const,
  titulo: "Vence hoje",
  mensagem: "Vence hoje: Aluguel — R$ 1.800,00",
  recursoTipo: "fixed_expense",
  recursoId: "fix-1",
  dataReferencia: new Date("2026-07-10T12:00:00"),
  valor: 1800,
  href: "/fixed",
  lida: false,
  lidaEm: null,
  dispensada: false,
  criadoEm: new Date("2026-07-10T08:00:00"),
  atualizadoEm: new Date("2026-07-10T08:00:00"),
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("notifications routes", () => {
  it("GET / lists notifications with unread meta and actions", async () => {
    listNotifications.mockResolvedValue([notificationRecord]);

    const response = await request(app).get("/api/v1/notifications");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0]._actions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "mark-read" }),
        expect.objectContaining({ name: "dismiss" }),
      ])
    );
    expect(response.body._meta.unreadCount).toBe(1);
    expect(response.body._links.readAll).toBeDefined();
  });

  it("GET /unread-count returns count", async () => {
    countUnreadNotifications.mockResolvedValue(3);

    const response = await request(app).get("/api/v1/notifications/unread-count");

    expect(response.status).toBe(200);
    expect(response.body.data.count).toBe(3);
  });

  it("PUT /:id/read marks notification as read", async () => {
    markNotificationRead.mockResolvedValue({ ...notificationRecord, lida: true, lidaEm: new Date() });

    const response = await request(app).put(`/api/v1/notifications/${NOTIFICATION_ID}/read`);

    expect(response.status).toBe(200);
    expect(response.body.data.lida).toBe(true);
    expect(markNotificationRead).toHaveBeenCalledWith(TEST_USER.id, NOTIFICATION_ID);
  });

  it("PUT /:id/dismiss dismisses notification", async () => {
    dismissNotification.mockResolvedValue({
      ...notificationRecord,
      dispensada: true,
      lida: true,
    });

    const response = await request(app).put(`/api/v1/notifications/${NOTIFICATION_ID}/dismiss`);

    expect(response.status).toBe(200);
    expect(response.body.data.dispensada).toBe(true);
  });

  it("PUT /:id/read returns 404 when missing", async () => {
    markNotificationRead.mockResolvedValue(null);

    const response = await request(app).put(`/api/v1/notifications/${NOTIFICATION_ID}/read`);

    expect(response.status).toBe(404);
  });

  it("POST /read-all marks all as read", async () => {
    markAllNotificationsRead.mockResolvedValue(2);

    const response = await request(app).post("/api/v1/notifications/read-all");

    expect(response.status).toBe(200);
    expect(response.body.data.updated).toBe(2);
  });
});
