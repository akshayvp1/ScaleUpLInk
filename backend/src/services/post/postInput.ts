import { Types } from "mongoose";
import { CreatePostInput, FeedPostRow } from "../../interfaces/IFeed";
import { BadRequestError } from "../../utils/error";

const MAX_CONTENT_LENGTH = 5000;
const MAX_COMMENT_LENGTH = 1000;
const MAX_HASHTAGS = 10;

export const assertObjectId = (value: string | undefined, label: string): string => {
  if (!value || !Types.ObjectId.isValid(value)) throw new BadRequestError(`Invalid ${label}`);
  return value;
};

const normalizeHashtags = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  const tags = value
    .filter((tag): tag is string => typeof tag === "string")
    .map((tag) => tag.replace(/^#+/, "").trim().toLowerCase())
    .filter((tag) => /^[\p{L}\p{N}_-]{1,40}$/u.test(tag));
  return [...new Set(tags)].slice(0, MAX_HASHTAGS);
};

/** Validates a create-post request body. Accepts `caption` (legacy) or `content`. */
export const parseCreatePostInput = (body: unknown): CreatePostInput => {
  const raw = (body ?? {}) as Record<string, unknown>;
  const contentSource = raw.content ?? raw.caption ?? "";
  if (typeof contentSource !== "string") throw new BadRequestError("Post text must be a string");

  const content = contentSource.trim();
  if (content.length > MAX_CONTENT_LENGTH) {
    throw new BadRequestError(`Post text cannot exceed ${MAX_CONTENT_LENGTH} characters`);
  }

  let mediaUrl: string | undefined;
  if (raw.mediaUrl !== undefined && raw.mediaUrl !== null && raw.mediaUrl !== "") {
    if (typeof raw.mediaUrl !== "string" || !/^https:\/\/\S+$/i.test(raw.mediaUrl)) {
      throw new BadRequestError("Media must be a valid https URL");
    }
    mediaUrl = raw.mediaUrl;
  }

  const mediaType = raw.mediaType === "video" ? "video" : "image";

  if (!content && !mediaUrl) throw new BadRequestError("Add some text or media to your post");

  return { content, mediaUrl, mediaType, hashtags: normalizeHashtags(raw.hashtags) };
};

/** Validates comment text and returns it trimmed. */
export const parseCommentText = (commentText: unknown): string => {
  if (typeof commentText !== "string" || !commentText.trim()) {
    throw new BadRequestError("Comment cannot be empty");
  }
  if (commentText.length > MAX_COMMENT_LENGTH) {
    throw new BadRequestError(`Comment cannot exceed ${MAX_COMMENT_LENGTH} characters`);
  }
  return commentText.trim();
};

/** Feed cursors are "<createdAt ISO>_<post id>". */
export const encodeCursor = (row: FeedPostRow): string =>
  `${new Date(row.createdAt).toISOString()}_${row._id.toString()}`;

export const decodeCursor = (
  cursor?: string
): { createdAt: Date; id: Types.ObjectId } | undefined => {
  if (!cursor) return undefined;
  const [iso, id] = cursor.split("_");
  const createdAt = new Date(iso ?? "");
  if (!id || !Types.ObjectId.isValid(id) || Number.isNaN(createdAt.getTime())) {
    throw new BadRequestError("Invalid cursor");
  }
  return { createdAt, id: new Types.ObjectId(id) };
};
