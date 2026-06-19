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

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = await getSessionUser(req);
  if (!user) {
    return problem(res, 401, "Unauthorized", "Authentication required");
  }
  req.user = user;
  return next();
}
