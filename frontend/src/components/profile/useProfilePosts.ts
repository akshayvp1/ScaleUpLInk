import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";

import postService from "../../services/post/postService";
import type { Post } from "../../types/post/post.types";

interface Options {
  /** Own profile: toast on load errors and on every like / unlike. */
  notify?: boolean;
}

/** A profile's posts plus the selected post and the like / delete / comment-count updates. */
export function useProfilePosts(ownerId: string | undefined, { notify = false }: Options = {}) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  useEffect(() => {
    setSelectedPost(null);
    if (!ownerId) {
      setPosts([]);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);
    postService
      .getPostByUserId(ownerId)
      .then((fetched) => {
        if (!cancelled) setPosts(fetched);
      })
      .catch((err) => {
        console.error("Error fetching posts:", err);
        if (cancelled) return;
        setError("Failed to load posts");
        if (notify) toast.error("Failed to load posts");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ownerId, notify]);

  /** Applies a patch to a post in the grid and in the open detail view. */
  const patchPost = (postId: string, patch: (post: Post) => Partial<Post>) => {
    setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, ...patch(p) } : p)));
    setSelectedPost((prev) => (prev && prev._id === postId ? { ...prev, ...patch(prev) } : prev));
  };

  const toggleLike = async (postId: string) => {
    const currentlyLiked = posts.find((p) => p._id === postId)?.isLiked ?? false;
    try {
      const result = currentlyLiked
        ? await postService.unLikePost(postId)
        : await postService.likePost(postId);
      patchPost(postId, () => ({ isLiked: result.liked, totalLikes: result.totalLikes }));
      if (notify) toast.success(currentlyLiked ? "Post unliked!" : "Post liked!");
    } catch (err) {
      console.error("Error updating like:", err);
      toast.error(notify ? "Failed to update like" : "Failed to like post");
    }
  };

  const deletePost = async (postId: string) => {
    try {
      await postService.deletePost(postId);
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      setSelectedPost((prev) => (prev?._id === postId ? null : prev));
      toast.success("Post deleted");
    } catch (err) {
      console.error("Error deleting post:", err);
      toast.error("Failed to delete post");
    }
  };

  const incrementComments = (postId: string) =>
    patchPost(postId, (p) => ({ totalComments: p.totalComments + 1 }));

  return {
    posts,
    isLoading,
    error,
    selectedPost,
    setSelectedPost,
    toggleLike,
    deletePost,
    incrementComments,
  };
}
