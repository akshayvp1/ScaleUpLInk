import { Request, Response } from "express";

/** Returns the authenticated user's id, or sends a 401 and returns null. */
export const requireUserId = (req: Request, res: Response): string | null => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ success: false, message: "User not authenticated" });
    return null;
  }
  return userId;
};

export const errorMessageOf = (error: unknown): string | undefined =>
  error instanceof Error ? error.message : (error as { message?: string } | null)?.message;

export const verifyPaymentErrorStatus = (message: string): number => {
  if (message === "Payment not found") return 404;
  if (message === "Payment does not belong to you") return 403;
  return 500;
};

export const ticketErrorStatus = (message: string): number => {
  if (message === "Ticket not found" || message === "Event not found for this ticket") return 404;
  if (message === "You can only verify tickets for your own events") return 403;
  if (message === "Ticket code is required" || message === "Unauthorized") return 400;
  return 500;
};
