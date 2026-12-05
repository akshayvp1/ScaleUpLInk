import { IConnection } from "../../interfaces/IConnection";
import { FeedConnectionStatus, FeedPost, FeedPostRow } from "../../interfaces/IFeed";

/** Viewer-specific lookups used to decorate feed rows. */
export interface FeedViewerContext {
  viewerId: string;
  likedIds: Set<string>;
  savedIds: Set<string>;
  connectionByUser: Map<string, FeedConnectionStatus>;
}

/** Indexes the viewer's connections by the *other* user's id. */
export const mapConnectionsByUser = (
  connections: IConnection[],
  viewerId: string
): Map<string, FeedConnectionStatus> => {
  const byUser = new Map<string, FeedConnectionStatus>();
  for (const connection of connections) {
    const requester = connection.requester.toString();
    const other = requester === viewerId ? connection.recipient.toString() : requester;
    byUser.set(other, {
      status: connection.status,
      connectionId: connection._id.toString(),
      isRequester: requester === viewerId,
    });
  }
  return byUser;
};

/** Converts a raw feed row into the API shape, with liked / saved / connection flags. */
export const toFeedPost = (row: FeedPostRow, ctx: FeedViewerContext): FeedPost => {
  const authorId = row.author._id.toString();
  const author = {
    _id: authorId,
    name: row.author.name,
    profileImage: row.author.profileImage,
    profession: row.author.profession,
    role: row.author.role,
  };
  const id = row._id.toString();

  return {
    _id: id,
    content: row.content ?? "",
    media: row.media ?? [],
    mediaType: row.mediaType ?? (row.media?.length ? "image" : "none"),
    postTag: row.postTag ?? [],
    totalLikes: row.totalLikes ?? 0,
    totalComments: row.totalComments ?? 0,
    totalShare: row.totalShare ?? 0,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    author,
    userid: author,
    isLiked: ctx.likedIds.has(id),
    isSaved: ctx.savedIds.has(id),
    connectionStatus:
      authorId === ctx.viewerId
        ? { status: "self" }
        : ctx.connectionByUser.get(authorId) ?? { status: "none" },
  };
};
