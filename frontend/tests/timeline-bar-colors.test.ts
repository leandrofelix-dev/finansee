import { describe, expect, it } from "vitest";

import { TIMELINE_BAR_PALETTE, timelineBarColor } from "@/lib/timeline-bar-colors";

describe("timelineBarColor", () => {
  it("picks a stable color from the predefined palette", () => {
    const first = timelineBarColor("installment-a");
    const second = timelineBarColor("installment-b");

    expect(TIMELINE_BAR_PALETTE).toContain(first);
    expect(TIMELINE_BAR_PALETTE).toContain(second);
    expect(timelineBarColor("installment-a")).toBe(first);
  });
});
