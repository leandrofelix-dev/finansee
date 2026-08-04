import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  FINANSEE_API_PORT: z.coerce.number().int().positive().default(3001),
  FINANSEE_DATABASE_URL: z.string().min(1),
  FINANSEE_BETTER_AUTH_SECRET: z.string().min(1).default("dev-secret-change-me"),
  FINANSEE_BETTER_AUTH_URL: z.string().url().default("http://localhost:3001"),
  FINANSEE_BETTER_AUTH_TRUSTED_ORIGINS: z.string().optional(),
  FINANSEE_CORS_ORIGIN: z.string().default("http://localhost:5173"),
  FINANSEE_VAPID_PUBLIC_KEY: z.string().optional(),
  FINANSEE_VAPID_PRIVATE_KEY: z.string().optional(),
  FINANSEE_VAPID_SUBJECT: z.string().default("mailto:noreply@finansee.local"),
  FINANSEE_PUSH_SYNC_INTERVAL_MS: z.coerce.number().int().positive().default(3_600_000),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

export function getEnv(): Env {
  if (!cached) {
    cached = envSchema.parse(process.env);
  }
  return cached;
}

export function getTrustedOrigins(): string[] {
  const env = getEnv();
  const fromAuth = env.FINANSEE_BETTER_AUTH_TRUSTED_ORIGINS?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const fromCors = env.FINANSEE_CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return [...new Set([...(fromAuth ?? []), ...fromCors])];
}

const PRIVATE_ORIGIN =
  /^https?:\/\/(?:localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|100\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})(?::\d+)?$/;

/** LAN/Tailscale/localhost — evita CORS ao acessar por IP ou hostname local. */
export function isPrivateNetworkOrigin(origin: string): boolean {
  return PRIVATE_ORIGIN.test(origin);
}
