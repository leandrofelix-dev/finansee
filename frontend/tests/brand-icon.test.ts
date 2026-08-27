import { describe, expect, it } from "vitest";

import { DEFAULT_ACCENT_COLOR } from "@/lib/accent-color";
import { brandIconColors, renderBrandIconSvgDataUrl } from "@/lib/brand-icon";

describe("brand-icon", () => {
  it("derives two-tone colors from the primary accent", () => {
    const colors = brandIconColors(DEFAULT_ACCENT_COLOR);
    expect(colors.top).toBe(DEFAULT_ACCENT_COLOR);
    expect(colors.bottom).not.toBe(colors.top);
    expect(colors.background).toBe("#000000");
  });

  it("builds an svg data url with the accent fills", () => {
    const svg = renderBrandIconSvgDataUrl("#0B6BCB");
    expect(svg.startsWith("data:image/svg+xml")).toBe(true);
    expect(decodeURIComponent(svg)).toContain("#0B6BCB");
    expect(decodeURIComponent(svg)).toContain("#000000");
  });
});
