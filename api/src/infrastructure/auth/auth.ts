import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { getEnv, getTrustedOrigins } from "../../config/env.js";
import { prisma } from "../prisma/client.js";

const env = getEnv();

/** Origens LAN/Tailscale sem listar IP a IP (better-auth aceita wildcards no host). */
const PRIVATE_ORIGIN_PATTERNS = [
  "http://localhost:*",
  "http://127.0.0.1:*",
  "192.168.*",
  "10.*",
  "100.*",
];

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
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  basePath: "/api/v1/auth",
  trustedOrigins: [...getTrustedOrigins(), ...PRIVATE_ORIGIN_PATTERNS],
  emailAndPassword: {
    enabled: true,
  },
  session: {
    maxAge: 60 * 60,
    updateAge: 15 * 60,
  },
});
