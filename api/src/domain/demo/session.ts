import { randomBytes } from "node:crypto";
import { prisma } from "../../infrastructure/prisma/client.js";
import { deleteUserCascade } from "../admin/users.js";

export const DEMO_EMAIL_DOMAIN = "demo.finansee.local";
export const DEMO_HEADER = "x-finansee-demo";
const TTL_MS = 2 * 60 * 60 * 1000;

type DemoSession = {
  userId: string;
  expiresAt: number;
};

const sessions = new Map<string, DemoSession>();
const hitsByIp = new Map<string, number[]>();

export function isDemoEmail(email: string) {
  return email.startsWith("demo+") && email.endsWith(`@${DEMO_EMAIL_DOMAIN}`);
}

export function demoEmail() {
  return `demo+${randomBytes(8).toString("hex")}@${DEMO_EMAIL_DOMAIN}`;
}

export function issueDemoToken(userId: string) {
  const token = randomBytes(24).toString("hex");
  sessions.set(token, { userId, expiresAt: Date.now() + TTL_MS });
  return token;
}

export function readDemoToken(token: string | undefined) {
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  session.expiresAt = Date.now() + TTL_MS;
  return session;
}

export function dropDemoToken(token: string) {
  const session = sessions.get(token);
  sessions.delete(token);
  return session?.userId ?? null;
}

export function allowDemoCreation(ip: string) {
  const now = Date.now();
  const recent = (hitsByIp.get(ip) ?? []).filter((stamp) => now - stamp < 60 * 60 * 1000);
  if (recent.length >= 20) {
    hitsByIp.set(ip, recent);
    return false;
  }
  recent.push(now);
  hitsByIp.set(ip, recent);
  return true;
}

export async function getDemoUser(token: string | undefined) {
  const session = readDemoToken(token);
  if (!session) return null;
  return prisma.usuario.findUnique({ where: { id: session.userId } });
}

export async function deleteDemoUser(userId: string) {
  const user = await prisma.usuario.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user || !isDemoEmail(user.email)) return;
  await deleteUserCascade(userId);
  for (const [token, session] of sessions) {
    if (session.userId === userId) sessions.delete(token);
  }
}

export async function purgeExpiredDemoSessions() {
  const now = Date.now();
  const expiredUserIds = new Set<string>();
  for (const [token, session] of sessions) {
    if (session.expiresAt <= now) {
      sessions.delete(token);
      expiredUserIds.add(session.userId);
    }
  }
  for (const userId of expiredUserIds) {
    await deleteDemoUser(userId);
  }

  const cutoff = new Date(now - TTL_MS);
  const orphans = await prisma.usuario.findMany({
    where: {
      email: { startsWith: "demo+", endsWith: `@${DEMO_EMAIL_DOMAIN}` },
      createdAt: { lt: cutoff },
    },
    select: { id: true },
  });
  for (const orphan of orphans) {
    await deleteDemoUser(orphan.id);
  }
}

export async function purgeAllDemoUsers() {
  sessions.clear();
  const users = await prisma.usuario.findMany({
    where: { email: { startsWith: "demo+", endsWith: `@${DEMO_EMAIL_DOMAIN}` } },
    select: { id: true },
  });
  for (const user of users) {
    await deleteDemoUser(user.id);
  }
}
