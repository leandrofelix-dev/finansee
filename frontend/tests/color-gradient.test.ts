import { describe, expect, it } from "vitest";

import {
  colorGradientCss,
  colorGradientStops,
  darkenColor,
  muteColor,
  resolveColorGradient,
  snapToSystemSwatch,
  SYSTEM_SWATCH_PALETTE,
} from "@/lib/color-gradient";

describe("color-gradient", () => {
  it("darkens a hex color", () => {
    expect(darkenColor("#3d5563")).toBe("#2c3d47");
  });

  it("mutes saturated colors", () => {
    const muted = muteColor("#007aff");
    expect(muted).not.toBe("#007aff");
    expect(muted).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("builds muted gradient stops from base color", () => {
    const stops = colorGradientStops("#007aff");
    expect(stops.from).not.toBe("#007aff");
    expect(stops.to).toBe(darkenColor(stops.from, 0.22));
  });

  it("builds css gradient string", () => {
    const css = colorGradientCss("#3d5563");
    expect(css).toContain("linear-gradient(135deg");
    expect(css).not.toContain("#007aff");
  });

  it("falls back to brand gradient when color is missing", () => {
    expect(resolveColorGradient(null)).toBe("var(--finansee-gradient)");
    expect(resolveColorGradient(undefined)).toBe("var(--finansee-gradient)");
  });

  it("snaps leftover saturated colors onto the system swatch palette", () => {
    const snapped = snapToSystemSwatch("#4F6EA2");
    expect(SYSTEM_SWATCH_PALETTE).toContain(snapped);

    const stops = colorGradientStops("#4F6EA2");
    expect(stops.from).toBe(muteColor(snapped));
    expect(stops.to).toBe(darkenColor(stops.from, 0.22));
  });
});
