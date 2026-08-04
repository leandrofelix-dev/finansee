import webpush from "web-push";
import { getEnv } from "../../config/env.js";
import { prisma } from "../../infrastructure/prisma/client.js";
import type { NotificationCandidate } from "../notification/sync.js";

let configured = false;

export function isPushConfigured() {
  const env = getEnv();
  return Boolean(env.FINANSEE_VAPID_PUBLIC_KEY && env.FINANSEE_VAPID_PRIVATE_KEY);
}

export function getVapidPublicKey() {
  return getEnv().FINANSEE_VAPID_PUBLIC_KEY ?? null;
}

function ensureWebPush() {
  if (configured) return true;
  const env = getEnv();
  if (!env.FINANSEE_VAPID_PUBLIC_KEY || !env.FINANSEE_VAPID_PRIVATE_KEY) {
    return false;
  }
  webpush.setVapidDetails(
    env.FINANSEE_VAPID_SUBJECT,
    env.FINANSEE_VAPID_PUBLIC_KEY,
    env.FINANSEE_VAPID_PRIVATE_KEY
  );
  configured = true;
  return true;
}

export type PushSubscriptionInput = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  userAgent?: string | null;
};

export async function savePushSubscription(userId: string, input: PushSubscriptionInput) {
  return prisma.inscricaoPush.upsert({
    where: { endpoint: input.endpoint },
    create: {
      usuarioId: userId,
      endpoint: input.endpoint,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      userAgent: input.userAgent ?? null,
    },
    update: {
      usuarioId: userId,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      userAgent: input.userAgent ?? null,
    },
  });
}

export async function deletePushSubscription(userId: string, endpoint: string) {
  const existing = await prisma.inscricaoPush.findFirst({
    where: { usuarioId: userId, endpoint },
  });
  if (!existing) return false;
  await prisma.inscricaoPush.delete({ where: { id: existing.id } });
  return true;
}

export async function listUsersWithPushSubscriptions() {
  const rows = await prisma.inscricaoPush.findMany({
    select: { usuarioId: true },
    distinct: ["usuarioId"],
  });
  return rows.map((row) => row.usuarioId);
}

async function removeGoneSubscription(endpoint: string) {
  await prisma.inscricaoPush.deleteMany({ where: { endpoint } });
}

export async function sendPushToUser(userId: string, candidates: NotificationCandidate[]) {
  if (!ensureWebPush() || candidates.length === 0) {
    return { sent: 0, failed: 0 };
  }

  const subscriptions = await prisma.inscricaoPush.findMany({
    where: { usuarioId: userId },
  });
  if (subscriptions.length === 0) {
    return { sent: 0, failed: 0 };
  }

  let sent = 0;
  let failed = 0;

  for (const candidate of candidates) {
    const payload = JSON.stringify({
      title: candidate.titulo,
      body: candidate.mensagem,
      href: candidate.href,
      tag: `${candidate.tipo}:${candidate.momento}:${candidate.recursoTipo}:${candidate.recursoId}:${candidate.dataReferencia.toISOString().slice(0, 10)}`,
      tipo: candidate.tipo,
    });

    await Promise.all(
      subscriptions.map(async (subscription) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: { p256dh: subscription.p256dh, auth: subscription.auth },
            },
            payload
          );
          sent += 1;
        } catch (error) {
          failed += 1;
          const statusCode =
            error && typeof error === "object" && "statusCode" in error
              ? Number((error as { statusCode: number }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            await removeGoneSubscription(subscription.endpoint);
          }
        }
      })
    );
  }

  return { sent, failed };
}
