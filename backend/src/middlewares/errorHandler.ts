import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { AppError } from "../utils/error";

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Express recognises error middleware by its 4-argument signature.
export const errorHandler = (err: unknown, _req: Request, res: Response, next: NextFunction): void => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    const code = (err as AppError & { code?: string }).code;
    res.status(err.statusCode).json({ success: false, message: err.message, ...(code ? { code } : {}) });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    res.status(400).json({ success: false, message: err.message });
    return;
  }

  console.error("[error] Unhandled error:", err);
  res.status(500).json({ success: false, message: "Internal server error" });
};
