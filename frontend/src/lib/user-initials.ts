export function getUserInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length >= 2) {
    return `${words[0]![0] ?? ""}${words[1]![0] ?? ""}`.toUpperCase();
  }

  if (words[0]) {
    return words[0].charAt(0).toUpperCase();
  }

  return "?";
}
