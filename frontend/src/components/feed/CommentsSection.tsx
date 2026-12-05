import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Loader2, SendHorizontal } from "lucide-react";
import { toast } from "react-hot-toast";

import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { UserAvatar } from "../common/UserAvatar";
import feedService from "../../services/feed/feedService";
import type { PostComment } from "../../types/feed.types";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { getErrorMessage } from "../../lib/apiError";
import { timeAgo } from "../../lib/format";

interface CommentsSectionProps {
  postId: string;
  onCommentAdded: () => void;
}

const commentAuthor = (comment: PostComment) =>
  typeof comment.userId === "object" ? comment.userId : { _id: comment.userId, name: "Member" };

/** Inline, lazily-loaded comment thread shown under a post. */
export function CommentsSection({ postId, onCommentAdded }: CommentsSectionProps) {
  const currentUser = useCurrentUser();
  const [comments, setComments] = useState<PostComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    feedService
      .getComments(postId)
      .then((list) => !cancelled && setComments(list))
      .catch((error) => !cancelled && toast.error(getErrorMessage(error, "Couldn't load comments")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [postId]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value || sending) return;

    setSending(true);
    try {
      const created = await feedService.addComment(postId, value);
      const withAuthor: PostComment =
        typeof created.userId === "object"
          ? created
          : { ...created, userId: { _id: currentUser.id ?? "", name: currentUser.name, profileImage: currentUser.profileImage } };
      setComments((prev) => [withAuthor, ...prev]);
      setText("");
      onCommentAdded();
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't post your comment"));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4 border-t border-border/60 px-4 py-3">
      <form onSubmit={submit} className="flex items-center gap-2">
        <UserAvatar name={currentUser.name} src={currentUser.profileImage} className="size-8" />
        <Input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Add a comment…"
          maxLength={1000}
          className="h-9 rounded-full"
          aria-label="Write a comment"
        />
        <Button type="submit" size="icon-sm" className="rounded-full" disabled={!text.trim() || sending} aria-label="Post comment">
          {sending ? <Loader2 className="animate-spin" /> : <SendHorizontal />}
        </Button>
      </form>

      {loading ? (
        <div className="flex justify-center py-2">
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        </div>
      ) : comments.length === 0 ? (
        <p className="py-1 text-center text-xs text-muted-foreground">Be the first to comment.</p>
      ) : (
        <ul className="space-y-3">
          {comments.map((comment) => {
            const author = commentAuthor(comment);
            const profilePath = author._id === currentUser.id ? "/profile" : `/profile/${author._id}`;
            return (
              <li key={comment._id} className="flex gap-2">
                <Link to={profilePath} className="shrink-0">
                  <UserAvatar name={author.name} src={"profileImage" in author ? author.profileImage : undefined} className="size-8" />
                </Link>
                <div className="min-w-0 flex-1 rounded-2xl bg-muted/60 px-3 py-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <Link to={profilePath} className="truncate text-xs font-semibold text-foreground hover:underline">
                      {author.name}
                    </Link>
                    <span className="shrink-0 text-[11px] text-muted-foreground">{timeAgo(comment.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-foreground/90">{comment.commentText}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default CommentsSection;
