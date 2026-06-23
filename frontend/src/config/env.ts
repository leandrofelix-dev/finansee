import { z } from "zod";

const envSchema = z.object({
  VITE_API_URL: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

export function getEnv(): Env {
  if (!cached) {
    cached = envSchema.parse(import.meta.env);
  }
  return cached;
}

const LOCAL_API_URLS = new Set([
  "http://localhost:3001",
  "http://127.0.0.1:3001",
]);

/** Same-origin em prod (proxy em serve-dist) e no dev (proxy do Vite). */
export function apiBaseUrl() {
  const raw = import.meta.env.VITE_API_URL;
  if (raw === undefined || raw === "") {
    return "";
  }

  const normalized = String(raw).replace(/\/$/, "");

  // Dev: URL local padrão da API → usar proxy do Vite (evita CORS e cookies cross-origin).
  if (import.meta.env.DEV && !import.meta.env.VITEST && LOCAL_API_URLS.has(normalized)) {
    return "";
  }

  return normalized;
}

export function resolveApiUrl(path: string) {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${apiBaseUrl()}${normalized}`;
}
