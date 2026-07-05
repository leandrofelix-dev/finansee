import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchCollection, fetchResource } from "@/lib/hateoas-helpers";

const apiGetCollection = vi.hoisted(() => vi.fn());
const apiGet = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api-client", () => ({
  apiGetCollection,
  apiGet,
  hasLink: vi.fn(),
}));

describe("hateoas fetch helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetchCollection returns empty data without link", async () => {
    const result = await fetchCollection(undefined);

    expect(result).toEqual({ data: [], links: {} });
    expect(apiGetCollection).not.toHaveBeenCalled();
  });

  it("fetchCollection loads collection from link href", async () => {
    apiGetCollection.mockResolvedValue({
      data: [{ id: "inv-1" }],
      _links: { self: { href: "/api/v1/invoices" } },
    });

    const result = await fetchCollection({ href: "/api/v1/invoices" });

    expect(apiGetCollection).toHaveBeenCalledWith("/api/v1/invoices");
    expect(result.data).toEqual([{ id: "inv-1" }]);
    expect(result.links.self?.href).toBe("/api/v1/invoices");
  });

  it("fetchResource returns null without link", async () => {
    expect(await fetchResource(undefined)).toBeNull();
  });

  it("fetchResource loads resource from link href", async () => {
    apiGet.mockResolvedValue({
      data: { id: "inv-1", valorReal: 1500 },
      _links: { self: { href: "/api/v1/invoices/inv-1" } },
    });

    const result = await fetchResource<{ id: string; valorReal: number }>({
      href: "/api/v1/invoices/inv-1",
    });

    expect(apiGet).toHaveBeenCalledWith("/api/v1/invoices/inv-1");
    expect(result?.data.valorReal).toBe(1500);
  });
});
