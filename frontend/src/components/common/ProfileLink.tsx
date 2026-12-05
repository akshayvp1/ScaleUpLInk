import type { MouseEvent, ReactNode } from "react";
import { Link } from "react-router-dom";

import { useCurrentUser } from "../../hooks/useCurrentUser";
import { profilePath } from "../../lib/profilePath";
import { cn } from "../../lib/utils";

interface ProfileLinkProps {
  /** The person's user id. Without one the children render as plain content. */
  userId?: string | null;
  /** Used for the accessible label, e.g. "View Asha's profile". */
  name?: string | null;
  children: ReactNode;
  className?: string;
  /** Runs before navigating, e.g. to close a modal or the story viewer. */
  onNavigate?: () => void;
}

/**
 * Makes a name or avatar open that person's profile. Clicks don't bubble, so
 * it is safe inside clickable cards and rows.
 */
export function ProfileLink({ userId, name, children, className, onNavigate }: ProfileLinkProps) {
  const { id: currentUserId } = useCurrentUser();
  if (!userId) return <span className={className}>{children}</span>;

  const handleClick = (event: MouseEvent) => {
    event.stopPropagation();
    onNavigate?.();
  };

  return (
    <Link
      to={profilePath(userId, currentUserId)}
      onClick={handleClick}
      aria-label={name ? `View ${name}'s profile` : "View profile"}
      className={cn(
        "rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring underline-offset-2",
        className
      )}
    >
      {children}
    </Link>
  );
}

export default ProfileLink;
