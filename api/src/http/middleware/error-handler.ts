import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export type ProblemDetails = {
  type: string;
  title: string;
  status: number;
  detail?: string;
  errors?: Array<{ field: string; message: string }>;
};

export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
    public type = "about:blank"
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function problem(
  res: Response,
  status: number,
  title: string,
  detail?: string,
  type = "about:blank",
  errors?: ProblemDetails["errors"]
) {
  const body: ProblemDetails = { type, title, status, ...(detail ? { detail } : {}), ...(errors ? { errors } : {}) };
  return res.status(status).json(body);
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return problem(res, err.status, err.message, err.message, err.type);
  }

  if (err instanceof ZodError) {
    return problem(res, 400, "Validation Error", "Invalid request data", "validation-error", err.errors.map((e) => ({
      field: e.path.join("."),
      message: e.message,
    })));
  }

  console.error(err);
  return problem(res, 500, "Internal Server Error", "An unexpected error occurred");
}
