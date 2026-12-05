import { Ticket } from "../../interfaces/IEvent";
import { BadRequestError } from "../error";

/** Field-level parsers for event input. Every failure throws a 400 BadRequestError. */

export function fail(message: string): never {
  throw new BadRequestError(message);
}

export const toTrimmedString = (value: unknown, label: string, maxLength: number): string => {
  if (typeof value !== "string") fail(`${label} is required`);
  const trimmed = value.trim();
  if (!trimmed) fail(`${label} is required`);
  if (trimmed.length > maxLength) fail(`${label} is too long`);
  return trimmed;
};

/** Trimmed string, optionally capped, or undefined when empty / not a string. */
export const toOptionalString = (value: unknown, maxLength?: number): string | undefined => {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const trimmed = value.trim();
  return maxLength === undefined ? trimmed : trimmed.slice(0, maxLength);
};

export const toFiniteNumber = (value: unknown, label: string): number => {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) fail(`${label} must be a valid number`);
  return num;
};

const MAX_TICKET_VALUE = 1_000_000;

export const normalizeTickets = (value: unknown): Ticket[] => {
  if (!Array.isArray(value) || value.length === 0) {
    fail("At least one ticket type is required");
  }

  return (value as unknown[]).map((raw, index) => {
    const label = `Ticket ${index + 1}`;
    const ticket = (raw ?? {}) as Partial<Ticket>;
    const type = toTrimmedString(ticket.type, `${label} name`, 80);
    const price = toFiniteNumber(ticket.price, `${label} price`);
    const quantity = toFiniteNumber(ticket.quantity, `${label} quantity`);

    if (price < 0) fail(`${label} price cannot be negative`);
    if (price > MAX_TICKET_VALUE) fail(`${label} price is too high`);
    if (!Number.isInteger(quantity) || quantity < 1) {
      fail(`${label} quantity must be a whole number of at least 1`);
    }
    if (quantity > MAX_TICKET_VALUE) fail(`${label} quantity is too high`);

    return { type, price, quantity };
  });
};
