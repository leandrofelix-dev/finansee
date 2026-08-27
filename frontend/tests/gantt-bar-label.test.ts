import { describe, expect, it } from "vitest";

import { ganttBarLabelShift } from "@/lib/gantt-bar-label";

describe("ganttBarLabelShift", () => {
  it("keeps the label at the start when the bar is fully in view", () => {
    expect(
      ganttBarLabelShift({
        contentLeft: 200,
        contentWidth: 400,
        labelWidth: 120,
        viewportLeft: 0,
      })
    ).toBe(0);
  });

  it("walks the label into the visible viewport as the bar scrolls left", () => {
    expect(
      ganttBarLabelShift({
        contentLeft: -80,
        contentWidth: 400,
        labelWidth: 120,
        viewportLeft: 0,
      })
    ).toBe(92);
  });

  it("stops before leaving the bar when only the end remains visible", () => {
    expect(
      ganttBarLabelShift({
        contentLeft: -300,
        contentWidth: 400,
        labelWidth: 120,
        viewportLeft: 0,
      })
    ).toBe(280);
  });
});
