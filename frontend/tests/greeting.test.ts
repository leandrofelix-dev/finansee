import { describe, expect, it } from "vitest";
import { timeOfDayGreeting } from "@/lib/greeting";

function atHour(hour: number) {
  return new Date(2026, 7, 27, hour, 0, 0);
}

describe("timeOfDayGreeting", () => {
  it("returns Bom dia from 5:00 to 11:59", () => {
    expect(timeOfDayGreeting(atHour(5))).toBe("Bom dia");
    expect(timeOfDayGreeting(atHour(11))).toBe("Bom dia");
  });

  it("returns Boa tarde from 12:00 to 17:59", () => {
    expect(timeOfDayGreeting(atHour(12))).toBe("Boa tarde");
    expect(timeOfDayGreeting(atHour(17))).toBe("Boa tarde");
  });

  it("returns Boa noite from 18:00 to 4:59", () => {
    expect(timeOfDayGreeting(atHour(18))).toBe("Boa noite");
    expect(timeOfDayGreeting(atHour(23))).toBe("Boa noite");
    expect(timeOfDayGreeting(atHour(0))).toBe("Boa noite");
    expect(timeOfDayGreeting(atHour(4))).toBe("Boa noite");
  });
});
