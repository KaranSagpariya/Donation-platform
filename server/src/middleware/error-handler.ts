import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

import type { HttpError } from "../utils/http-error";

const isProd = process.env.NODE_ENV === "production";

export function errorHandler(
  err: HttpError,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: "ValidationError",
      issues: err.format(),
    });
    return;
  }

  const status = err.status ?? 500;
  const payload: Record<string, unknown> = {
    error: err.name || "Error",
    message: err.message,
  };

  if (!isProd) {
    payload.stack = err.stack;
    if (err.details) {
      payload.details = err.details;
    }
  }

  res.status(status).json(payload);
}

