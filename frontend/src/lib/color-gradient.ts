import type { CSSProperties } from "react";

const HEX_COLOR = /^#([0-9a-f]{6})$/i;
const MUTED_NEUTRAL: [number, number, number] = [28, 28, 30];
const BRAND_MUTED_START = "#3d5563";
const BRAND_MUTED_END = "#1e3330";

/** Paleta escura e dessaturada usada em categorias, cartões e chips. */
export const SYSTEM_SWATCH_PALETTE = [
  "#3d5563",
  "#2d4a45",
  "#4a5568",
  "#5c6b5a",
  "#6b5b52",
  "#52596b",
  "#4d5d6b",
  "#3f4f4a",
  "#5a6068",
  "#6a6358",
  "#45525a",
  "#8e8e93",
] as const;

export function normalizeHex(color: string): string | null {
  const trimmed = color.trim();
  const match = trimmed.match(HEX_COLOR);
  if (!match) return null;
  return `#${match[1].toLowerCase()}`;
}

function hexToRgb(hex: string): [number, number, number] | null {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  const value = Number.parseInt(normalized.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b]
    .map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** Escurece a cor (~22–28% mais escuro). */
export function darkenColor(hex: string, amount = 0.28): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const factor = 1 - amount;
  return rgbToHex(rgb[0] * factor, rgb[1] * factor, rgb[2] * factor);
}

/** Reduz saturação e vibrância — mix com cinza escuro + achatamento cromático. */
export function muteColor(hex: string, grayMix = 0.24, desaturateFactor = 0.58): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;

  const mixed = rgb.map((channel, index) => channel * (1 - grayMix) + MUTED_NEUTRAL[index] * grayMix);
  const avg = (mixed[0] + mixed[1] + mixed[2]) / 3;
  const desat = mixed.map((channel) => channel * desaturateFactor + avg * (1 - desaturateFactor));

  return rgbToHex(desat[0], desat[1], desat[2]);
}

/** Encaixa uma cor na paleta dessaturada do sistema. */
export function snapToSystemSwatch(color: string): string {
  const rgb = hexToRgb(color);
  if (!rgb) {
    return SYSTEM_SWATCH_PALETTE[0];
  }

  let best: string = SYSTEM_SWATCH_PALETTE[0];
  let bestDist = Number.POSITIVE_INFINITY;

  for (const swatch of SYSTEM_SWATCH_PALETTE) {
    const other = hexToRgb(swatch);
    if (!other) {
      continue;
    }

    const dist =
      (rgb[0] - other[0]) ** 2 + (rgb[1] - other[1]) ** 2 + (rgb[2] - other[2]) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = swatch;
    }
  }

  return best;
}

export function colorGradientStops(color: string): { from: string; to: string } {
  const base = snapToSystemSwatch(normalizeHex(color) ?? BRAND_MUTED_START);
  const from = muteColor(base);
  const to = darkenColor(from, 0.22);
  return { from, to };
}

export function colorGradientCss(color: string, angleDeg = 135): string {
  const { from, to } = colorGradientStops(color);
  return `linear-gradient(${angleDeg}deg, ${from} 0%, ${to} 100%)`;
}

export function colorGradientStyle(color: string, angleDeg = 135): CSSProperties {
  return { backgroundImage: colorGradientCss(color, angleDeg) };
}

export function resolveColorGradient(color?: string | null): string {
  if (!color || color.startsWith("var(")) {
    return "var(--finansee-gradient)";
  }
  return colorGradientCss(color);
}

export const brandGradientCss = "var(--finansee-gradient)";
export const brandMutedGradientStops = { from: BRAND_MUTED_START, to: BRAND_MUTED_END };
