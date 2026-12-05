import { injectable, inject } from "tsyringe";
import { FilterQuery, PipelineStage, Types } from "mongoose";

import { IPost } from "../../interfaces/IPost";
import { CreatePostInput, FeedPostRow } from "../../interfaces/IFeed";
import { Post } from "../../models/postModel";
import { Like } from "../../models/likeModel";
import { Comment } from "../../models/commentModel";
import { Share } from "../../models/shareModel";
import UserModel from "../../models/userModel";
import { IPostRepository, PostSharePreview } from "./interface/IPostRepository";

export interface FeedQueryOptions {
  filter: FilterQuery<IPost>;
  limit: number;
  /** Return posts strictly older than this cursor (createdAt + _id tie-breaker). */
  before?: { createdAt: Date; id: Types.ObjectId };
}

const AUTHOR_FIELDS = { _id: 1, name: 1, username: 1, profileImage: 1, profession: 1, role: 1 };

@injectable()
class PostRepository implements IPostRepository {
  constructor(@inject("PostModel") private readonly postModel: typeof Post) {}

  async create(userId: string, input: CreatePostInput): Promise<IPost> {
    return this.postModel.create({
      userid: new Types.ObjectId(userId),
      content: input.content,
      media: input.mediaUrl ? [input.mediaUrl] : [],
      mediaType: input.mediaUrl ? input.mediaType ?? "image" : "none",
      postTag: input.hashtags,
    });
  }

  /**
   * Returns active posts matching `filter`, newest first, joined with an
   * author summary. Posts by blocked users are skipped.
   */
  async findFeed({ filter, limit, before }: FeedQueryOptions): Promise<FeedPostRow[]> {
    const match: FilterQuery<IPost> = { ...filter, status: { $ne: "hidden" } };

    if (before) {
      match.$and = [
        ...(match.$and ?? []),
        {
          $or: [
            { createdAt: { $lt: before.createdAt } },
            { createdAt: before.createdAt, _id: { $lt: before.id } },
          ],
        },
      ];
    }

    const pipeline: PipelineStage[] = [
      { $match: match },
      { $sort: { createdAt: -1, _id: -1 } },
      {
        $lookup: {
          from: UserModel.collection.name,
          localField: "userid",
          foreignField: "_id",
          as: "author",
          pipeline: [{ $match: { isActive: { $ne: false } } }, { $project: AUTHOR_FIELDS }],
        },
      },
      { $unwind: "$author" },
      { $limit: limit },
      {
        $project: {
          content: 1,
          media: 1,
          mediaType: 1,
          postTag: 1,
          totalLikes: 1,
          totalComments: 1,
          totalShare: 1,
          createdAt: 1,
          updatedAt: 1,
          author: 1,
        },
      },
    ];

    return this.postModel.aggregate<FeedPostRow>(pipeline);
  }

  async findFeedRowById(postId: string): Promise<FeedPostRow | null> {
    if (!Types.ObjectId.isValid(postId)) return null;
    const [row] = await this.findFeed({ filter: { _id: new Types.ObjectId(postId) }, limit: 1 });
    return row ?? null;
  }

  async getSavedPostIds(userId: string): Promise<Types.ObjectId[]> {
    const user = await UserModel.findById(userId).select("savedPost").lean();
    return (user?.savedPost ?? []) as Types.ObjectId[];
  }

  async toggleSavePost(userId: string, postId: string): Promise<{ saved: boolean; savedPost: string[] }> {
    const user = await UserModel.findById(userId).select("savedPost");
    if (!user) throw new Error("User not found");

    const postObjectId = new Types.ObjectId(postId);
    const alreadySaved = (user.savedPost ?? []).some((id: Types.ObjectId) => id.toString() === postId);

    const updated = await UserModel.findByIdAndUpdate(
      userId,
      alreadySaved ? { $pull: { savedPost: postObjectId } } : { $addToSet: { savedPost: postObjectId } },
      { new: true }
    ).select("savedPost");

    return {
      saved: !alreadySaved,
      savedPost: (updated?.savedPost ?? []).map((id: Types.ObjectId) => id.toString()),
    };
  }

  /** Deletes a post and everything that hangs off it. */
  async deleteWithRelations(postId: string): Promise<boolean> {
    const deleted = await this.postModel.findByIdAndDelete(postId);
    if (!deleted) return false;

    const postObjectId = new Types.ObjectId(postId);
    await Promise.all([
      Like.deleteMany({ postId: postObjectId }),
      Comment.deleteMany({ postId: postObjectId }),
      Share.deleteMany({ postId: postObjectId }),
      UserModel.updateMany({ savedPost: postObjectId }, { $pull: { savedPost: postObjectId } }),
    ]);
    return true;
  }

  async findOwnerId(postId: string): Promise<string | null> {
    if (!Types.ObjectId.isValid(postId)) return null;
    const post = await this.postModel.findById(postId).select("userid").lean();
    return post ? post.userid.toString() : null;
  }

  async getSharePreview(postId: string): Promise<PostSharePreview | null> {
    if (!Types.ObjectId.isValid(postId)) return null;

    const post = await this.postModel
      .findById(postId)
      .select("content media userid")
      .populate("userid", "name")
      .lean()
      .exec();

    if (!post) return null;

    const author = post.userid as unknown as { name?: string } | null;
    return {
      postContent: String(post.content ?? "").slice(0, 500),
      postMedia: Array.isArray(post.media) ? post.media[0] : undefined,
      postAuthorName: author?.name,
    };
  }
}

export default PostRepository;
