import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveApiUrl } from "@/config/env";
import { ApiError, apiGet, followLink, hasLink } from "@/lib/api-client";

describe("resolveApiUrl", () => {
  it("prefixes relative API paths with base URL", () => {
    vi.stubEnv("VITE_API_URL", "http://localhost:3001");
    expect(resolveApiUrl("/api/v1/health")).toBe("http://localhost:3001/api/v1/health");
  });
});

describe("hasLink", () => {
  it("detects available relations", () => {
    expect(hasLink({ self: { href: "/api/v1/categories" } }, "self")).toBe(true);
    expect(hasLink({ self: { href: "/api/v1/categories" } }, "delete")).toBe(false);
  });
});

describe("apiGet", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_URL", "http://localhost:3001");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("parses HATEOAS responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          data: { status: "ok" },
          _links: { self: { href: "/api/v1/health" } },
        }),
      })
    );

    const response = await apiGet<{ status: string }>("/api/v1/health");
    expect(response.data.status).toBe("ok");
    expect(response._links.self.href).toBe("/api/v1/health");
  });

  it("throws ApiError for problem details", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        statusText: "Unauthorized",
        json: async () => ({
          type: "about:blank",
          title: "Unauthorized",
          status: 401,
          detail: "Authentication required",
        }),
      })
    );

    await expect(apiGet("/api/v1/me")).rejects.toBeInstanceOf(ApiError);
  });
});

describe("followLink", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses link method and href", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ data: { success: true }, _links: {} }),
      })
    );

    await followLink({ href: "/api/v1/categories/1", method: "DELETE" });
    expect(fetch).toHaveBeenCalledWith(
      resolveApiUrl("/api/v1/categories/1"),
      expect.objectContaining({ method: "DELETE", credentials: "include" })
    );
  });
});
