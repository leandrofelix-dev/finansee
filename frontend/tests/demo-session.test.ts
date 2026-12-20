import { describe, expect, it } from "vitest";
import { isDemoLocation } from "@/lib/demo-session";

describe("isDemoLocation", () => {
  it("reconhece só o prefixo /demo", () => {
    expect(isDemoLocation("/demo")).toBe(true);
    expect(isDemoLocation("/demo/cards")).toBe(true);
    expect(isDemoLocation("/")).toBe(false);
    expect(isDemoLocation("/demonstration")).toBe(false);
  });
});
