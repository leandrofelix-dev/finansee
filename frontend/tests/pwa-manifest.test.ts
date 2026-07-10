import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const publicDir = join(process.cwd(), "public");

describe("PWA installability assets", () => {
  it("ships a Chromium-compatible manifest.json", () => {
    const manifest = JSON.parse(readFileSync(join(publicDir, "manifest.json"), "utf8"));

    expect(manifest.name).toBeTruthy();
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.description).toBeTruthy();
    expect(manifest.start_url).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.background_color).toBeTruthy();
    expect(manifest.theme_color).toBeTruthy();

    const anyIcons = manifest.icons.filter((icon: { purpose?: string }) => icon.purpose === "any");
    const maskableIcons = manifest.icons.filter(
      (icon: { purpose?: string }) => icon.purpose === "maskable"
    );
    expect(anyIcons.some((icon: { sizes: string }) => icon.sizes === "192x192")).toBe(true);
    expect(anyIcons.some((icon: { sizes: string }) => icon.sizes === "512x512")).toBe(true);
    expect(maskableIcons.some((icon: { sizes: string }) => icon.sizes === "192x192")).toBe(true);
    expect(maskableIcons.some((icon: { sizes: string }) => icon.sizes === "512x512")).toBe(true);
  });

  it("service worker registers fetch handling for installability", () => {
    const sw = readFileSync(join(publicDir, "sw.js"), "utf8");
    expect(sw).toContain('addEventListener("fetch"');
    expect(sw).toContain("caches.open");
    expect(sw).toContain("/api");
  });
});
