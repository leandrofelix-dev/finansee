import type { NextFunction, Request, Response } from "express";
import { getSessionUser } from "../../infrastructure/auth/session.js";
import { problem } from "./error-handler.js";

declare global {
  namespace Express {
    interface Request {
      user?: NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;
    }
  }
}

function isCurrentlyBanned(user: { banned?: boolean | null; banExpires?: Date | string | null }) {
  if (!user.banned) {
    return false;
  }
  if (!user.banExpires) {
    return true;
  }
  const expires = user.banExpires instanceof Date ? user.banExpires : new Date(user.banExpires);
  return expires.getTime() > Date.now();
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = await getSessionUser(req);
  if (!user) {
    return problem(res, 401, "Unauthorized", "Authentication required");
  }
  if (isCurrentlyBanned(user)) {
    return problem(res, 403, "Forbidden", "Sua conta está bloqueada");
  }
  req.user = user;
  return next();
}
