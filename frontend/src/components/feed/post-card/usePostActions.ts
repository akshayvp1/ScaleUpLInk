import { useState } from "react";
import { toast } from "react-hot-toast";

import feedService from "../../../services/feed/feedService";
import type { FeedPost } from "../../../types/feed.types";
import { getErrorMessage } from "../../../lib/apiError";

/** Optimistic like / save, copy link and delete for a feed post. */
export function usePostActions(
  post: FeedPost,
  onUpdate: (postId: string, patch: Partial<FeedPost>) => void,
  onDelete: (postId: string) => void
) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [liking, setLiking] = useState(false);

  const toggleLike = async () => {
    if (liking) return;
    const wasLiked = post.isLiked;
    setLiking(true);
    onUpdate(post._id, { isLiked: !wasLiked, totalLikes: Math.max(0, post.totalLikes + (wasLiked ? -1 : 1)) });
    try {
      const result = wasLiked ? await feedService.unlike(post._id) : await feedService.like(post._id);
      onUpdate(post._id, { isLiked: result.liked, totalLikes: result.totalLikes });
    } catch (error) {
      onUpdate(post._id, { isLiked: wasLiked, totalLikes: post.totalLikes });
      toast.error(getErrorMessage(error));
    } finally {
      setLiking(false);
    }
  };

  const toggleSave = async () => {
    const wasSaved = post.isSaved;
    onUpdate(post._id, { isSaved: !wasSaved });
    try {
      const { saved } = await feedService.toggleSave(post._id);
      onUpdate(post._id, { isSaved: saved });
      toast.success(saved ? "Saved to your list" : "Removed from saved");
    } catch (error) {
      onUpdate(post._id, { isSaved: wasSaved });
      toast.error(getErrorMessage(error));
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/post/${post._id}`);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await feedService.deletePost(post._id);
      onDelete(post._id);
      toast.success("Post deleted");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return { toggleLike, toggleSave, copyLink, handleDelete, confirmDelete, setConfirmDelete, deleting };
}
