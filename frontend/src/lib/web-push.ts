import { apiGet, apiRequest } from "@/lib/api-client";

const SW_PATH = "/sw.js";

export function isStandaloneDisplay() {
  if (typeof window === "undefined") return false;
  const media =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(display-mode: standalone)").matches
      : false;
  const iosStandalone =
    "standalone" in window.navigator &&
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return media || iosStandalone;
}

/** iPhone/iPad — Web Push só funciona no PWA da Tela de Início. */
export function isIosDevice() {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua);
  const iPadOs = window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1;
  return iOS || iPadOs;
}

export function isPushSupported() {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

/** Pode pedir permissão agora (desktop/Android, ou iOS já instalado como PWA). */
export function canRequestPushPermission() {
  if (!isPushSupported()) return false;
  if (isIosDevice()) return isStandaloneDisplay();
  return true;
}

export async function registerServiceWorker() {
  if (!isPushSupported()) return null;
  return navigator.serviceWorker.register(SW_PATH);
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

export async function getPushPermission(): Promise<NotificationPermission> {
  if (!isPushSupported()) return "denied";
  return Notification.permission;
}

export async function subscribeToPush() {
  if (!isPushSupported()) {
    throw new Error("Este dispositivo não suporta notificações push");
  }

  const registration = (await navigator.serviceWorker.ready) ?? (await registerServiceWorker());
  if (!registration) {
    throw new Error("Não foi possível registrar o service worker");
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error("Permissão de notificação negada");
  }

  const vapid = await apiGet<{ publicKey: string | null }>("/api/v1/push/vapid-public-key");
  const publicKey = vapid.data.publicKey;
  if (!publicKey) {
    throw new Error("Web Push não configurado no servidor");
  }

  const existing = await registration.pushManager.getSubscription();
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    }));

  const json = subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    throw new Error("Subscription push inválida");
  }

  await apiRequest("/api/v1/push/subscriptions", {
    method: "POST",
    body: {
      endpoint: json.endpoint,
      keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
      userAgent: navigator.userAgent,
    },
  });

  return subscription;
}

export async function unsubscribeFromPush() {
  if (!isPushSupported()) return false;
  const registration = await navigator.serviceWorker.getRegistration(SW_PATH);
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return false;

  await apiRequest("/api/v1/push/subscriptions", {
    method: "DELETE",
    body: { endpoint: subscription.endpoint },
  }).catch(() => undefined);

  await subscription.unsubscribe();
  return true;
}

export async function hasActivePushSubscription() {
  if (!isPushSupported()) return false;
  const registration = await navigator.serviceWorker.getRegistration(SW_PATH);
  const subscription = await registration?.pushManager.getSubscription();
  return Boolean(subscription);
}
