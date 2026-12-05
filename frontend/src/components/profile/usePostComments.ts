import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";

import postService from "../../services/post/postService";
import type { Comment } from "../../types/post/post.types";

/** Comments aren't embedded in the post payload: load them whenever a different post opens. */
export function usePostComments(postId: string | undefined) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!postId) {
      setComments([]);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    postService
      .getComments(postId)
      .then((loaded) => {
        if (!cancelled) setComments(loaded);
      })
      .catch((err) => {
        console.error("Error fetching comments:", err);
        if (!cancelled) toast.error("Failed to load comments");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [postId]);

  const appendComment = (comment: Comment) => setComments((prev) => [...prev, comment]);

  return { comments, isLoading, appendComment };
}
