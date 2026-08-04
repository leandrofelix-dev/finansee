import "../src/config/load-root-env.js";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

describe("GET /api/v1/health", () => {
  it("returns ok with HATEOAS links", async () => {
    const app = createApp();
    const response = await request(app).get("/api/v1/health");

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("ok");
    expect(response.body._links.self.href).toBe("/api/v1/health");
    expect(response.body._links.api.href).toBe("/api/v1");
  });
});

describe("GET /api/v1", () => {
  it("returns API root with discovery links", async () => {
    const app = createApp();
    const response = await request(app).get("/api/v1");

    expect(response.status).toBe(200);
    expect(response.body.data.name).toBe("Finances API");
    expect(response.body._links.health.href).toBe("/api/v1/health");
  });
});

describe("unknown route", () => {
  it("returns RFC 7807 problem details", async () => {
    const app = createApp();
    const response = await request(app).get("/api/v1/unknown");

    expect(response.status).toBe(404);
    expect(response.body.title).toBe("Not Found");
  });
});
