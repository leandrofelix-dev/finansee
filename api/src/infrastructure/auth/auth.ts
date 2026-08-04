import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { getEnv, getTrustedOrigins, isPrivateNetworkOrigin } from "../../config/env.js";
import { prisma } from "../prisma/client.js";

const env = getEnv();

/** Wildcards no formato que o better-auth entende (origem completa). */
const PRIVATE_ORIGIN_PATTERNS = [
  "http://localhost:*",
  "http://127.0.0.1:*",
  "http://192.168.*.*:*",
  "http://10.*.*.*:*",
  "http://100.*.*.*:*",
];

function resolveTrustedOrigins(requestOrigin?: string | null): string[] {
  const configured = [...getTrustedOrigins(), ...PRIVATE_ORIGIN_PATTERNS];
  if (requestOrigin && isPrivateNetworkOrigin(requestOrigin)) {
    return [...new Set([...configured, requestOrigin])];
  }
  return configured;
}

export const auth = betterAuth({
  advanced: {
    ipAddress: {
      ipAddressHeaders: ["x-forwarded-for", "x-real-ip"],
    },
  },
  user: {
    modelName: "usuario",
    additionalFields: {
      role: { type: "string", defaultValue: "user", input: false },
      banned: { type: "boolean", defaultValue: false, input: false },
      banReason: { type: "string", required: false, input: false },
      banExpires: { type: "date", required: false, input: false },
    },
  },
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  secret: env.FINANSEE_BETTER_AUTH_SECRET,
  baseURL: env.FINANSEE_BETTER_AUTH_URL,
  basePath: "/api/v1/auth",
  trustedOrigins: async (request) => {
    const origin = request?.headers?.get?.("origin") ?? request?.headers?.get?.("Origin");
    return resolveTrustedOrigins(origin);
  },
  emailAndPassword: {
    enabled: true,
  },
  session: {
    maxAge: 60 * 60,
    updateAge: 15 * 60,
  },
});
