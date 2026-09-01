import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FinanseeLogo } from "@/components/atoms/FinanseeLogo";

vi.mock("@/hooks/useAccentColor", () => ({
  useAccentColor: () => ({ accentColor: "#F5C518", setAccentColor: vi.fn() }),
}));

afterEach(() => {
  cleanup();
});

describe("FinanseeLogo", () => {
  it("renders the wordmark as HTML text instead of a raster image", () => {
    render(<FinanseeLogo size="md" />);

    expect(screen.getByRole("img", { name: "finansee" })).toBeTruthy();
    expect(screen.getByText("FINANSEE")).toBeTruthy();
    expect(document.querySelector("img")).toBeNull();
  });

  it("renders the compact mark without the wordmark", () => {
    render(<FinanseeLogo showWordmark={false} size="sm" />);

    expect(screen.getByRole("img", { name: "finansee" })).toBeTruthy();
    expect(screen.queryByText("FINANSEE")).toBeNull();
    expect(document.querySelector("img")).toBeNull();
  });
});
