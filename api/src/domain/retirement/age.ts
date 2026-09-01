/** Calendar age in whole years from a YYYY-MM-DD birth date. */
export function ageFromBirthDate(birthDateKey: string, on = new Date()): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDateKey.trim());
  if (!match) {
    throw new Error("birthDate must be YYYY-MM-DD");
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  let age = on.getFullYear() - year;
  const reachedBirthday = on.getMonth() + 1 > month || (on.getMonth() + 1 === month && on.getDate() >= day);
  if (!reachedBirthday) {
    age -= 1;
  }

  return age;
}

export function dateKeyFromDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}
