import type { AxiosRequestConfig } from "axios";
import type { Post, Comment } from "../../types/post/post.types";
import { api } from "../../utils/axiosInterceptor";
import {
  getConnectionId,
  type ConnectionRecord,
  type ConnectionRef,
  type ConnectionStatusResult,
  type LikeResult,
  type PostFormData,
  type PostUser,
  type SavePostResult,
  type ShareDetails,
} from "./postService.types";

export type {
  ConnectionStatus,
  ConnectionStatusResult,
  ConnectionUser,
  ConnectionRecord,
  ShareDetails,
} from "./postService.types";

// Response bodies are loosely shaped; each method narrows to its declared return type.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Body = any;

const get = async (url: string, config?: AxiosRequestConfig): Promise<Body> =>
  (await api.shared.get(url, config)).data;
const post = async (url: string, body?: unknown): Promise<Body> =>
  (await api.shared.post(url, body)).data;
const enc = encodeURIComponent;

class PostService {
  // Posts
  async addPost(postData: PostFormData): Promise<void> {
    await api.shared.post("/add-post", postData);
  }

  async getUsersPosts(): Promise<Post[]> {
    try {
      return (await get("/get-posts")).posts || [];
    } catch (error) {
      console.error("Error fetching user posts:", error);
      return [];
    }
  }

  async getUserById(userId: string): Promise<PostUser> {
    return (await get(`/users/${userId}`)).user;
  }

  async getCurrentUser(): Promise<PostUser> {
    return (await get("/current-user")).user;
  }

  async getFeedPosts(page = 1, limit = 10): Promise<Post[]> {
    return (await get(`/feed?page=${page}&limit=${limit}`)).posts || [];
  }

  async deletePost(postId: string): Promise<void> {
    await api.shared.delete(`/posts/${postId}`);
  }

  async getPostByUserId(userId: string): Promise<Post[]> {
    return (await get(`/posts/user/${userId}`)).posts || [];
  }

  // Likes, saves, comments
  async likePost(postId: string): Promise<LikeResult> {
    return (await post(`/posts/${postId}/like`)).post;
  }

  async unLikePost(postId: string): Promise<LikeResult> {
    return (await post(`/posts/${postId}/unlike`)).post;
  }

  async savePost(postId: string): Promise<SavePostResult> {
    const data = await post(`/posts/${postId}/save`);
    return { saved: data.saved, savedPost: data.savedPost };
  }

  async addComment(postId: string, commentText: string): Promise<Comment> {
    return (await post(`/posts/${postId}/comment`, { commentText })).post;
  }

  async getComments(postId: string): Promise<Comment[]> {
    return (await get(`/posts/${postId}/comments`)).comments || [];
  }

  // Shares
  async sharePost(postId: string): Promise<{ totalShare: number }> {
    return (await post(`/posts/${postId}/share`)).post;
  }

  async shareToUsers(postId: string, userIds: string[]): Promise<{ totalShare: number }> {
    return (await post(`/posts/${postId}/share-to-users`, { userIds })).post;
  }

  async getShareDetails(postId: string, sharedBy?: string): Promise<ShareDetails> {
    return get(`/posts/${postId}/share-details`, { params: sharedBy ? { sharedBy } : undefined });
  }

  // Connections
  async sendConnectionRequest(userId: string): Promise<ConnectionRecord> {
    return (await post("/connections/request", { userId })).data;
  }

  /** Accepts an id or a connection object; always sends only the `_id`. */
  async respondToConnectionRequest(connection: ConnectionRef, accept: boolean): Promise<ConnectionRecord> {
    const connectionId = getConnectionId(connection);
    return (await post(`/connections/${enc(connectionId)}/respond`, { accept })).data;
  }

  async cancelConnectionRequest(connection: ConnectionRef): Promise<void> {
    await api.shared.post(`/connections/${enc(getConnectionId(connection))}/cancel`);
  }

  async removeConnection(userId: string): Promise<void> {
    await api.shared.delete(`/connections/${enc(userId)}`);
  }

  async getConnectionStatus(userId: string): Promise<ConnectionStatusResult> {
    const data = (await get(`/connections/status/${enc(userId)}`)).data;
    return {
      status: data?.status || "none",
      connectionId: typeof data?.connectionId === "object" ? data.connectionId?._id : data?.connectionId,
      isRequester: data?.isRequester,
    };
  }

  async getPendingConnectionRequests(): Promise<ConnectionRecord[]> {
    return (await get("/connections/pending")).data || [];
  }

  async getConnections(): Promise<ConnectionRecord[]> {
    return (await get("/connections")).data || [];
  }

  async getConnectionsForUser(userId: string): Promise<ConnectionRecord[]> {
    return (await get(`/connections/list/${enc(userId)}`)).data || [];
  }
}

export default new PostService();
