/** Parse YYYY-MM-DD as a local calendar date at noon (avoids UTC midnight → day-before shift). */
export function parseLocalDateInput(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return new Date(year, month, day, 12, 0, 0, 0);
  }
  return new Date(value);
}
