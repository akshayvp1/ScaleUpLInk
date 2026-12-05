import { Request } from "express";

export interface MessagePageQuery {
  /** Only messages created strictly before this time. */
  before?: Date;
  limit: number;
}

export const DEFAULT_MESSAGE_PAGE = 50;
const MAX_MESSAGE_PAGE = 200;

/** Reads `?before=<ISO date>&limit=` for chat history pagination. */
export const parseMessagePage = (req: Request): MessagePageQuery => {
  const limitRaw = Number.parseInt(String(req.query.limit ?? ""), 10);
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, MAX_MESSAGE_PAGE) : DEFAULT_MESSAGE_PAGE;
  const before = typeof req.query.before === "string" ? new Date(req.query.before) : undefined;
  return { limit, before: before && !Number.isNaN(before.getTime()) ? before : undefined };
};
