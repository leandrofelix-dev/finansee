import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRouterTestApp, TEST_USER } from "../helpers/http-test-helpers.js";

const mkdir = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const writeFile = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));

vi.mock("fs/promises", () => ({
  mkdir,
  writeFile,
}));

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser: vi.fn().mockResolvedValue(TEST_USER),
}));

import { uploadRouter } from "../../src/http/routes/v1/upload.routes.js";

const app = createRouterTestApp(uploadRouter, "/api/v1/upload");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("upload routes", () => {
  it("POST / rejects request without file", async () => {
    const response = await request(app).post("/api/v1/upload");

    expect(response.status).toBe(400);
    expect(response.body.title).toBe("Nenhum arquivo enviado");
  });

  it("POST / saves uploaded file and returns url", async () => {
    const response = await request(app)
      .post("/api/v1/upload")
      .attach("file", Buffer.from("hello"), "receipt.png");

    expect(response.status).toBe(200);
    expect(response.body.data.url).toMatch(/^\/uploads\//);
    expect(mkdir).toHaveBeenCalled();
    expect(writeFile).toHaveBeenCalled();
  });
});
