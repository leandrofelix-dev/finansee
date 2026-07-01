import { categoryColorOptions } from "@/components/moleculas/forms/category-colors";

export const TIMELINE_BAR_PALETTE = categoryColorOptions;

function hashString(value: string) {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }

  return Math.abs(hash);
}

export function timelineBarColor(installmentId: string, palette: readonly string[] = TIMELINE_BAR_PALETTE) {
  if (palette.length === 0) {
    return categoryColorOptions[0];
  }

  return palette[hashString(installmentId) % palette.length];
}
