const GREETINGS = {
  morning: "Bom dia",
  afternoon: "Boa tarde",
  evening: "Boa noite",
} as const;

export type TimeOfDayGreeting = (typeof GREETINGS)[keyof typeof GREETINGS];

/** pt-BR: manhã 05–11, tarde 12–17, noite 18–04. */
export function timeOfDayGreeting(now: Date = new Date()): TimeOfDayGreeting {
  const hour = now.getHours();

  if (hour >= 5 && hour < 12) {
    return GREETINGS.morning;
  }

  if (hour >= 12 && hour < 18) {
    return GREETINGS.afternoon;
  }

  return GREETINGS.evening;
}
