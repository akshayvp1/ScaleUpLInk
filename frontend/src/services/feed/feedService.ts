import { api } from "../../utils/axiosInterceptor";
import type { CreatePostPayload, FeedPage, FeedPost, FeedScope, PostComment } from "../../types/feed.types";

/** All post / feed API calls used by the feed UI. */
const feedService = {
  async getFeed(scope: FeedScope, cursor?: string | null, limit = 10): Promise<FeedPage> {
    const { data } = await api.shared.get<FeedPage>("/feed", {
      params: { scope, limit, ...(cursor ? { cursor } : {}) },
    });
    return data;
  },

  async getUserPosts(userId: string): Promise<FeedPage> {
    const { data } = await api.shared.get<FeedPage>(`/posts/user/${encodeURIComponent(userId)}`);
    return { posts: data.posts ?? [], nextCursor: data.nextCursor ?? null };
  },

  async createPost(payload: CreatePostPayload): Promise<FeedPost> {
    const { data } = await api.shared.post<{ post: FeedPost }>("/add-post", payload);
    return data.post;
  },

  async deletePost(postId: string): Promise<void> {
    await api.shared.delete(`/posts/${postId}`);
  },

  async like(postId: string): Promise<{ liked: boolean; totalLikes: number }> {
    const { data } = await api.shared.post(`/posts/${postId}/like`);
    return data.post;
  },

  async unlike(postId: string): Promise<{ liked: boolean; totalLikes: number }> {
    const { data } = await api.shared.post(`/posts/${postId}/unlike`);
    return data.post;
  },

  async toggleSave(postId: string): Promise<{ saved: boolean }> {
    const { data } = await api.shared.post(`/posts/${postId}/save`);
    return { saved: Boolean(data.saved) };
  },

  async getComments(postId: string): Promise<PostComment[]> {
    const { data } = await api.shared.get<{ comments: PostComment[] }>(`/posts/${postId}/comments`);
    return data.comments ?? [];
  },

  async addComment(postId: string, commentText: string): Promise<PostComment> {
    const { data } = await api.shared.post<{ comment: PostComment }>(`/posts/${postId}/comment`, { commentText });
    return data.comment;
  },
};

export default feedService;
