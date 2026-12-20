import { resolveApiUrl } from "@/config/env";

const DEMO_TOKEN_KEY = "finansee-demo-token";

let demoToken: string | null = null;
let starting: Promise<void> | null = null;

export function isDemoLocation(pathname = window.location.pathname) {
  return pathname === "/demo" || pathname.startsWith("/demo/");
}

export function getDemoToken() {
  return demoToken;
}

export function demoRequestHeaders(): Record<string, string> {
  return demoToken ? { "X-Finansee-Demo": demoToken } : {};
}

async function deleteDemoToken(token: string) {
  await fetch(resolveApiUrl("/api/v1/demo"), {
    method: "DELETE",
    headers: { "X-Finansee-Demo": token },
    keepalive: true,
  }).catch(() => undefined);
}

export function startDemoSession() {
  if (!starting) {
    starting = (async () => {
      const previous = sessionStorage.getItem(DEMO_TOKEN_KEY);
      if (previous) {
        await deleteDemoToken(previous);
        sessionStorage.removeItem(DEMO_TOKEN_KEY);
      }

      const response = await fetch(resolveApiUrl("/api/v1/demo"), { method: "POST" });
      if (!response.ok) {
        throw new Error("Não foi possível abrir a demonstração.");
      }
      const body = (await response.json()) as { token?: string };
      if (!body.token) {
        throw new Error("Não foi possível abrir a demonstração.");
      }
      demoToken = body.token;
      sessionStorage.setItem(DEMO_TOKEN_KEY, body.token);
    })().catch((error) => {
      starting = null;
      throw error;
    });
  }
  return starting;
}

export async function endDemoSession() {
  const token = demoToken ?? sessionStorage.getItem(DEMO_TOKEN_KEY);
  demoToken = null;
  starting = null;
  sessionStorage.removeItem(DEMO_TOKEN_KEY);
  if (token) await deleteDemoToken(token);
}

export function releaseDemoSessionOnLeave() {
  const token = demoToken;
  if (!token) return;
  void deleteDemoToken(token);
}
