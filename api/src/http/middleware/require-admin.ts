import type { NextFunction, Request, Response } from "express";
import { problem } from "./error-handler.js";

/**
 * Deve ser usado após `requireAuth`, que popula `req.user`.
 * Restringe o acesso a usuários com role de admin.
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return problem(res, 401, "Unauthorized", "Authentication required");
  }
  if (req.user.role !== "admin") {
    return problem(res, 403, "Forbidden", "Acesso restrito a administradores");
  }
  return next();
}
