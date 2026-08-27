import { describe, expect, it } from "vitest";

import {
  ACCENT_PRESETS,
  DEFAULT_ACCENT_COLOR,
  contrastRatio,
  isAccentReadable,
  normalizeAccentHex,
  onAccentColor,
} from "@/lib/accent-color";

describe("accent-color", () => {
  it("normalizes hex colors", () => {
    expect(normalizeAccentHex("#f5c518")).toBe("#F5C518");
    expect(normalizeAccentHex("blue")).toBeNull();
  });

  it("uses dark text on the default yellow accent", () => {
    expect(onAccentColor(DEFAULT_ACCENT_COLOR)).toBe("#111111");
    expect(isAccentReadable(DEFAULT_ACCENT_COLOR)).toBe(true);
    expect(contrastRatio("#111111", DEFAULT_ACCENT_COLOR)).toBeGreaterThan(4.5);
  });

  it("uses light text on a dark accent", () => {
    expect(onAccentColor("#0B6BCB")).toBe("#FFFFFF");
    expect(isAccentReadable("#0B6BCB")).toBe(true);
  });

  it("uses dark text on mid-luminance presets like gold and green", () => {
    expect(onAccentColor("#D4A017")).toBe("#111111");
    expect(onAccentColor("#34C759")).toBe("#111111");
    expect(isAccentReadable("#D4A017")).toBe(true);
    expect(isAccentReadable("#34C759")).toBe(true);
  });

  it("keeps every preset readable on the button label", () => {
    for (const preset of ACCENT_PRESETS) {
      expect(isAccentReadable(preset.value)).toBe(true);
    }
  });
});
