import { Request, Response } from "express";
import { ITokenPayload } from "../../utils/jwt";
import { AppError, BadRequestError } from "../../utils/error";

export type AuthenticatedRequest = Request & { user?: ITokenPayload };

/** Maps the plain Error messages thrown by ConnectionService to HTTP status codes. */
const ERROR_STATUS: Record<string, number> = {
  CANNOT_CONNECT_SELF: 400,
  REQUEST_ALREADY_PENDING: 409,
  ALREADY_CONNECTED: 409,
  NOT_FOUND: 404,
  FORBIDDEN: 403,
  ALREADY_RESOLVED: 409,
};

/** The authenticated user's id, or a 401 `{ message }` response via the error path. */
export const requireUserId = (req: AuthenticatedRequest): string => {
  const userId = req.user?.id;
  if (!userId) throw new AppError("User not authenticated", 401);
  return userId;
};

/** A non-blank string value, or a 400 `{ message }` response via the error path. */
export const requireString = (value: unknown, message: string): string => {
  if (typeof value !== "string" || !value.trim()) throw new BadRequestError(message);
  return value;
};

const respondWithError = (
  res: Response,
  error: unknown,
  action: string,
  fallbackMessage: string
): void => {
  if (error instanceof AppError) {
    const code = (error as AppError & { code?: string }).code;
    res.status(error.statusCode).json({ message: error.message, ...(code ? { code } : {}) });
    return;
  }

  const messageKey = error instanceof Error ? error.message : "";
  console.error(`${action} error:`, error);
  res.status(ERROR_STATUS[messageKey] || 500).json({ message: messageKey || fallbackMessage });
};

/**
 * Runs a controller action and turns any thrown error into the controller's
 * `{ message, code? }` error response. The central error middleware is not
 * used because it adds `success: false` and would change the response body.
 */
export const handleConnectionAction = async (
  res: Response,
  action: string,
  fallbackMessage: string,
  run: () => Promise<void>
): Promise<void> => {
  try {
    await run();
  } catch (error) {
    respondWithError(res, error, action, fallbackMessage);
  }
};
