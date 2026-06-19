import type { Request, Response } from "express";
import { problem } from "./error-handler.js";

export function notFoundHandler(_req: Request, res: Response) {
  return problem(res, 404, "Not Found", "The requested resource was not found");
}
