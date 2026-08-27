import {
  DEFAULT_ACCENT_COLOR,
  mixHex,
  normalizeAccentHex,
} from "@/lib/accent-color";

const ICON_BG = "#000000";
const FAVICON_LINK_ID = "finansee-favicon";
const APPLE_TOUCH_LINK_ID = "finansee-apple-touch-icon";
const MANIFEST_LINK_ID = "finansee-manifest";

let manifestObjectUrl: string | null = null;
let lastAppliedAccent: string | null = null;

export type BrandIconColors = {
  top: string;
  bottom: string;
  background: string;
};

/** Two-tone mark: vivid primary on top, darkened primary below (matches historic iso mark). */
export function brandIconColors(accentHex: string): BrandIconColors {
  const primary = normalizeAccentHex(accentHex) ?? DEFAULT_ACCENT_COLOR;
  return {
    top: primary,
    bottom: mixHex(primary, "#000000", 0.42),
    background: ICON_BG,
  };
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

/** Flat-bottom semicircle (arc on top), matching `/iso.png`. */
function fillUpwardSemicircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fill: string
) {
  ctx.beginPath();
  ctx.arc(cx, cy, radius, Math.PI, 0, false);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawBrandIcon(
  ctx: CanvasRenderingContext2D,
  size: number,
  accentHex: string,
  options?: { maskable?: boolean }
) {
  const colors = brandIconColors(accentHex);
  const maskable = options?.maskable ?? false;
  const pad = maskable ? size * 0.1 : 0;
  const frame = size - pad * 2;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = colors.background;
  if (maskable) {
    ctx.fillRect(0, 0, size, size);
  } else {
    roundRectPath(ctx, 0, 0, size, size, size * 0.22);
    ctx.fill();
  }

  const cx = pad + frame / 2;
  const markRadius = frame * 0.22;
  const gap = frame * 0.045;
  const topCy = pad + frame * 0.38;
  const bottomCy = topCy + markRadius + gap;

  fillUpwardSemicircle(ctx, cx, topCy, markRadius, colors.top);
  fillUpwardSemicircle(ctx, cx, bottomCy, markRadius, colors.bottom);
}

export function renderBrandIconDataUrl(
  size: number,
  accentHex: string,
  options?: { maskable?: boolean }
): string | null {
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  drawBrandIcon(ctx, size, accentHex, options);
  return canvas.toDataURL("image/png");
}

export function renderBrandIconSvgDataUrl(accentHex: string): string {
  const colors = brandIconColors(accentHex);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${colors.background}"/><path fill="${colors.top}" d="M146 194A110 110 0 0 0 366 194Z"/><path fill="${colors.bottom}" d="M146 328A110 110 0 0 0 366 328Z"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function ensureLink(rel: string, id: string, type?: string): HTMLLinkElement {
  let link = document.getElementById(id) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement("link");
    link.id = id;
    link.rel = rel;
    if (type) link.type = type;
    document.head.appendChild(link);
  }
  return link;
}

function setThemeColor(accentHex: string) {
  const primary = normalizeAccentHex(accentHex) ?? DEFAULT_ACCENT_COLOR;
  let meta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = primary;
}

function updateSplashMark(dataUrl: string) {
  const splash = document.querySelector<HTMLImageElement>(".app-splash__logo");
  if (splash) splash.src = dataUrl;
}

function updateDynamicManifest(accentHex: string, icon192: string, icon512: string, icon192Maskable: string, icon512Maskable: string) {
  const primary = normalizeAccentHex(accentHex) ?? DEFAULT_ACCENT_COLOR;
  const manifest = {
    id: "/",
    name: "finansee",
    short_name: "finansee",
    description: "Finanças pessoais — pagamentos e recebimentos",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui", "browser"],
    background_color: ICON_BG,
    theme_color: primary,
    lang: "pt-BR",
    dir: "ltr",
    categories: ["finance", "productivity"],
    icons: [
      { src: icon192, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: icon512, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: icon192Maskable, sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: icon512Maskable, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };

  if (manifestObjectUrl) {
    URL.revokeObjectURL(manifestObjectUrl);
    manifestObjectUrl = null;
  }

  const blob = new Blob([JSON.stringify(manifest)], { type: "application/manifest+json" });
  manifestObjectUrl = URL.createObjectURL(blob);

  const existing = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (existing && !existing.id) {
    existing.remove();
  }

  const link = ensureLink("manifest", MANIFEST_LINK_ID);
  link.href = manifestObjectUrl;
}

/** Updates favicon, apple-touch-icon, theme-color, splash mark and dynamic web manifest. */
export function applyBrandIcons(accentHex: string) {
  if (typeof document === "undefined") return;

  const primary = normalizeAccentHex(accentHex) ?? DEFAULT_ACCENT_COLOR;
  if (lastAppliedAccent === primary) return;
  lastAppliedAccent = primary;

  const faviconSvg = renderBrandIconSvgDataUrl(primary);
  const icon192 = renderBrandIconDataUrl(192, primary);
  const icon512 = renderBrandIconDataUrl(512, primary);
  const icon192Maskable = renderBrandIconDataUrl(192, primary, { maskable: true });
  const icon512Maskable = renderBrandIconDataUrl(512, primary, { maskable: true });

  const favicon = ensureLink("icon", FAVICON_LINK_ID, "image/svg+xml");
  favicon.href = faviconSvg;

  // Remove static icon links so the dynamic one wins.
  document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]:not(#' + FAVICON_LINK_ID + ")").forEach((node) => {
    node.remove();
  });

  if (icon192) {
    const apple = ensureLink("apple-touch-icon", APPLE_TOUCH_LINK_ID);
    apple.href = icon192;
    document
      .querySelectorAll<HTMLLinkElement>('link[rel="apple-touch-icon"]:not(#' + APPLE_TOUCH_LINK_ID + ")")
      .forEach((node) => node.remove());
    updateSplashMark(icon192);
  }

  setThemeColor(primary);

  if (icon192 && icon512 && icon192Maskable && icon512Maskable) {
    updateDynamicManifest(primary, icon192, icon512, icon192Maskable, icon512Maskable);
  }
}
