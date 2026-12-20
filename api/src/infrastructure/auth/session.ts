import type { Request } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { DEMO_HEADER, getDemoUser } from "../../domain/demo/session.js";
import { auth } from "./auth.js";

export async function getSessionUser(req: Request) {
  const demoToken = req.header(DEMO_HEADER);
  if (demoToken) {
    return getDemoUser(demoToken);
  }

  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });
  return session?.user ?? null;
}
