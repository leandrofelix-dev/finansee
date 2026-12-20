import { describe, expect, it } from "vitest";
import {
  allowDemoCreation,
  demoEmail,
  dropDemoToken,
  isDemoEmail,
  issueDemoToken,
  readDemoToken,
} from "../../src/domain/demo/session.js";

describe("demo session", () => {
  it("issues a token that resolves to the demo user and stops after drop", () => {
    const token = issueDemoToken("user-demo");
    expect(readDemoToken(token)?.userId).toBe("user-demo");
    expect(dropDemoToken(token)).toBe("user-demo");
    expect(readDemoToken(token)).toBeNull();
  });

  it("marks only demo emails", () => {
    const email = demoEmail();
    expect(isDemoEmail(email)).toBe(true);
    expect(isDemoEmail("teste@example.com")).toBe(false);
  });

  it("limits demo creation per address", () => {
    const ip = `test-${Date.now()}`;
    for (let index = 0; index < 20; index += 1) {
      expect(allowDemoCreation(ip)).toBe(true);
    }
    expect(allowDemoCreation(ip)).toBe(false);
  });
});
