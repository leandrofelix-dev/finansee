import { parseLocalDateInput } from "../../domain/dates.js";

/** Parses YYYY-MM-DD (and datetime strings) as a local calendar date at noon. */
export function parseBodyDate(value: string) {
  return parseLocalDateInput(value);
}
