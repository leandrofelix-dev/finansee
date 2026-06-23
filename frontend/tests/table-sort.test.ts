import { describe, expect, it } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { compareNumbers, compareStrings, useTableSort } from "@/lib/table-sort";

describe("table sort helpers", () => {
  it("compares strings in pt-BR order", () => {
    expect(compareStrings("Maquininha", "Sapatênis")).toBeLessThan(0);
  });

  it("compares numbers", () => {
    expect(compareNumbers(10, 20)).toBeLessThan(0);
  });
});

describe("useTableSort", () => {
  const items = [
    { name: "Charlie", value: 30 },
    { name: "Alpha", value: 10 },
    { name: "Bravo", value: 20 },
  ];

  const comparators = {
    name: (left: (typeof items)[number], right: (typeof items)[number]) =>
      compareStrings(left.name, right.name),
    value: (left: (typeof items)[number], right: (typeof items)[number]) =>
      compareNumbers(left.value, right.value),
  };

  it("cycles through asc, desc and cleared sort", () => {
    const { result } = renderHook(() => useTableSort(items, comparators));

    expect(result.current.sortedItems.map((item) => item.name)).toEqual([
      "Charlie",
      "Alpha",
      "Bravo",
    ]);

    act(() => result.current.toggleSort("name"));
    expect(result.current.sortedItems.map((item) => item.name)).toEqual([
      "Alpha",
      "Bravo",
      "Charlie",
    ]);

    act(() => result.current.toggleSort("name"));
    expect(result.current.sortedItems.map((item) => item.name)).toEqual([
      "Charlie",
      "Bravo",
      "Alpha",
    ]);

    act(() => result.current.toggleSort("name"));
    expect(result.current.sortedItems.map((item) => item.name)).toEqual([
      "Charlie",
      "Alpha",
      "Bravo",
    ]);
  });
});
