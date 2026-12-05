import { Response } from "express";
import { refreshCookieOptions } from "../../../utils/refreshCookie";

const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** Sets the 7-day httpOnly refresh-token cookie. */
export const setRefreshCookie = (res: Response, refreshToken: string | undefined): void => {
  res.cookie("refreshToken", refreshToken, refreshCookieOptions(REFRESH_COOKIE_MAX_AGE_MS));
};

/** Known errors become 400 with their message; anything else is a generic 500. */
export const sendAuthError = (res: Response, error: unknown): void => {
  if (error instanceof Error) {
    res.status(400).json({ success: false, message: error.message, error: error.message });
    return;
  }
  const message = "An unexpected error occurred";
  res.status(500).json({ success: false, message, error: message });
};
