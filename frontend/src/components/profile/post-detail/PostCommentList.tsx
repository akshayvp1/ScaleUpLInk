import type { ReactNode } from "react";

import UserAvatar from "../../common/UserAvatar";
import ProfileLink from "../../common/ProfileLink";
import type { Comment, Post } from "../../../types/post/post.types";
import { getCommentUser } from "../profileUtils";

export interface PostAuthor {
  _id?: string;
  name?: string | null;
  profileImage?: string;
}

interface PostCommentListProps {
  post: Post | null;
  author: PostAuthor;
  comments: Comment[];
  isLoading: boolean;
  /** Closes the modal before opening someone's profile. */
  onOpenProfile?: () => void;
}

interface CommentRowProps {
  author?: PostAuthor;
  text: ReactNode;
  date: string;
  onOpenProfile?: () => void;
}

function CommentRow({ author, text, date, onOpenProfile }: CommentRowProps) {
  return (
    <div className="flex mb-4">
      <ProfileLink userId={author?._id} name={author?.name} onNavigate={onOpenProfile} className="mr-3 shrink-0 rounded-full">
        <UserAvatar name={author?.name} src={author?.profileImage} className="size-8 ring-1 ring-border" />
      </ProfileLink>
      <div>
        <p>
          <ProfileLink userId={author?._id} name={author?.name} onNavigate={onOpenProfile} className="font-semibold text-sm text-foreground">
            {author?.name ?? "Unknown"}
          </ProfileLink>{" "}
          <span className="text-sm text-foreground">{text}</span>
        </p>
        <p className="text-xs text-muted-foreground mt-1">{date}</p>
      </div>
    </div>
  );
}

/** The post caption followed by its comments. */
export function PostCommentList({ post, author, comments, isLoading, onOpenProfile }: PostCommentListProps) {
  return (
    <div className="flex-grow overflow-y-auto p-4">
      {post && (
        <CommentRow
          author={{ ...author, name: author.name ?? "User" }}
          text={post.content}
          date={post.createdAt ? new Date(post.createdAt).toLocaleString() : "Unknown date"}
          onOpenProfile={onOpenProfile}
        />
      )}
      {isLoading ? (
        <div className="flex justify-center py-6">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted border-t-primary" />
        </div>
      ) : comments.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">No comments yet.</p>
      ) : (
        comments.map((comment) => (
          <CommentRow
            key={comment._id}
            author={getCommentUser(comment)}
            text={comment.commentText}
            date={new Date(comment.createdAt).toLocaleString()}
            onOpenProfile={onOpenProfile}
          />
        ))
      )}
    </div>
  );
}

export default PostCommentList;
