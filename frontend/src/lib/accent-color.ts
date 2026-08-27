export const DEFAULT_ACCENT_COLOR = "#F5C518";
export const ACCENT_STORAGE_KEY = "finansee-accent";

export const ACCENT_PRESETS = [
  { id: "yellow", label: "Amarelo", value: "#F5C518" },
  { id: "gold", label: "Ouro", value: "#D4A017" },
  { id: "blue", label: "Azul", value: "#0B6BCB" },
  { id: "teal", label: "Teal", value: "#2DD4BF" },
  { id: "green", label: "Verde", value: "#34C759" },
] as const;

const HEX = /^#([0-9a-fA-F]{6})$/;

export function normalizeAccentHex(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = value.trim().match(HEX);
  return match ? `#${match[1]!.toUpperCase()}` : null;
}

function hexToRgb(hex: string): [number, number, number] | null {
  const normalized = normalizeAccentHex(hex);
  if (!normalized) return null;
  const value = Number.parseInt(normalized.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function channelToLinear(channel: number) {
  const srgb = channel / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  return 0.2126 * channelToLinear(rgb[0]) + 0.7152 * channelToLinear(rgb[1]) + 0.0722 * channelToLinear(rgb[2]);
}

export function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

const ON_ACCENT_DARK = "#111111";
const ON_ACCENT_LIGHT = "#FFFFFF";

export function onAccentColor(hex: string): string {
  return contrastRatio(ON_ACCENT_DARK, hex) >= contrastRatio(ON_ACCENT_LIGHT, hex)
    ? ON_ACCENT_DARK
    : ON_ACCENT_LIGHT;
}

export function isAccentReadable(hex: string): boolean {
  return contrastRatio(onAccentColor(hex), hex) >= 4.5;
}

export function mixHex(hex: string, withHex: string, amount: number): string {
  const from = hexToRgb(hex);
  const to = hexToRgb(withHex);
  if (!from || !to) return hex;
  const mix = (index: number) => Math.round(from[index]! * (1 - amount) + to[index]! * amount);
  return `#${[mix(0), mix(1), mix(2)]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

export function getStoredAccentColor(): string {
  if (typeof window === "undefined") return DEFAULT_ACCENT_COLOR;
  return normalizeAccentHex(window.localStorage.getItem(ACCENT_STORAGE_KEY)) ?? DEFAULT_ACCENT_COLOR;
}

export function persistAccentColor(hex: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACCENT_STORAGE_KEY, hex);
}

export function applyAccentColor(hex: string) {
  if (typeof document === "undefined") return DEFAULT_ACCENT_COLOR;

  const normalized = normalizeAccentHex(hex) ?? DEFAULT_ACCENT_COLOR;
  const onPrimary = onAccentColor(normalized);
  const hover = mixHex(normalized, "#000000", 0.14);
  const end = mixHex(normalized, "#000000", 0.58);
  const root = document.documentElement;

  root.style.setProperty("--finansee-primary", normalized);
  root.style.setProperty("--finansee-on-primary", onPrimary);
  root.style.setProperty("--finansee-primary-hover", hover);
  root.style.setProperty("--finansee-primary-muted", `color-mix(in srgb, ${normalized} 16%, transparent)`);
  root.style.setProperty("--finansee-gradient-start", normalized);
  root.style.setProperty("--finansee-gradient-end", end);
  root.style.setProperty("--finansee-gradient", `linear-gradient(135deg, ${normalized} 0%, ${end} 100%)`);
  root.style.setProperty("--finansee-accent", normalized);
  root.style.setProperty("--finansee-accent-dark", end);
  root.style.setProperty("--finansee-info-fg", normalized);
  root.style.setProperty("--primary", normalized);
  root.style.setProperty("--primary-foreground", onPrimary);
  root.style.setProperty("--ring", normalized);
  root.style.setProperty("--sidebar-primary", normalized);
  root.style.setProperty("--sidebar-primary-foreground", onPrimary);
  root.style.setProperty("--sidebar-ring", normalized);
  root.style.setProperty("--accent-foreground", normalized);

  return normalized;
}
