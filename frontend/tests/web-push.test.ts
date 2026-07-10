import { describe, expect, it } from "vitest";
import { isPushSupported, isStandaloneDisplay } from "@/lib/web-push";

describe("web-push helpers", () => {
  it("reports push support based on browser APIs", () => {
    expect(typeof isPushSupported()).toBe("boolean");
  });

  it("reports standalone display based on matchMedia", () => {
    expect(typeof isStandaloneDisplay()).toBe("boolean");
  });
});
