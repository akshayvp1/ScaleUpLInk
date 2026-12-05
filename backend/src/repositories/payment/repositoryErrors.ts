import { IBooking } from "../../interfaces/IBooking";

export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Unknown error";

export const isDuplicateKeyError = (error: unknown): boolean =>
  typeof error === "object" && error !== null && "code" in error && (error as { code?: number }).code === 11000;

/**
 * Runs a repository query, logging failures and rethrowing them as
 * `"<failure>: <original message>"` so callers get a consistent error shape.
 */
export const withRepoError = async <T>(
  logMessage: string,
  failure: string,
  run: () => Promise<T>
): Promise<T> => {
  try {
    return await run();
  } catch (error: unknown) {
    console.error(logMessage, error);
    throw new Error(`${failure}: ${errorMessage(error)}`);
  }
};

type LegacyBooking = IBooking & { seats?: unknown[]; quantity?: number };

/**
 * Tickets are the source of truth for how many people were admitted.
 * Legacy `seats`/`quantity` fallbacks are kept only for old bookings.
 */
export const countAdmittedSeats = (booking: IBooking): number => {
  const legacy = booking as LegacyBooking;
  if (Array.isArray(booking.tickets) && booking.tickets.length > 0) return booking.tickets.length;
  if (Array.isArray(legacy.seats) && legacy.seats.length > 0) return legacy.seats.length;
  return legacy.quantity ?? 1;
};
