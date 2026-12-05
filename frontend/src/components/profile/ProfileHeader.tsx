import { useState, type ReactNode } from "react";

import type { IUser } from "../../types/auth/auth.types";

interface ProfileHeaderProps {
  profile: IUser;
  /** Shown instead of the photo when there is none or it fails to load. */
  avatarFallback: ReactNode;
  /** Edit / settings for your own profile, connection actions for others. */
  actions: ReactNode;
  /** Usually <ProfileStats />. */
  stats: ReactNode;
  /** Extra content under the bio (e.g. a locked-details hint). */
  footer?: ReactNode;
}

/** Cover band, avatar, name, @username, profession, actions, stats and bio. */
export function ProfileHeader({ profile, avatarFallback, actions, stats, footer }: ProfileHeaderProps) {
  // Remember which URL failed, so a changed photo gets a fresh attempt.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = profile.profileImage;

  return (
    <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft">
      <div className="relative h-28 bg-gradient-to-r from-sidebar via-sidebar to-primary/80 sm:h-36">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(13,148,136,0.35),transparent_45%)]" />
      </div>
      <div className="px-5 pb-7 sm:px-8">
        <div className="flex flex-col items-center md:flex-row md:items-end md:gap-8">
          <div className="-mt-14 shrink-0 sm:-mt-16">
            {src && failedSrc !== src ? (
              <img
                src={src}
                alt={profile.name || "User"}
                className="h-28 w-28 rounded-full border-4 border-card object-cover shadow-lg sm:h-36 sm:w-36"
                onError={() => setFailedSrc(src)}
              />
            ) : (
              avatarFallback
            )}
          </div>
          <div className="mt-4 flex min-w-0 flex-grow flex-col gap-5 text-center md:mt-0 md:pb-1 md:text-left">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="break-words text-2xl font-bold tracking-tight text-foreground [font-family:var(--font-display)]">
                  {profile.name || "Unnamed User"}
                </h1>
                {profile.username && <p className="text-sm text-muted-foreground">@{profile.username}</p>}
                <p className="mt-1 text-sm font-medium text-primary">
                  {profile.profession || profile.role || ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                {actions}
              </div>
            </div>
            {stats}
            <div>
              <p className="mx-auto max-w-2xl whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground md:mx-0">
                {profile.bio || "No bio yet."}
              </p>
              {footer}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Round placeholder used when a profile has no photo. */
export function AvatarPlaceholder({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  const className =
    "flex h-28 w-28 items-center justify-center rounded-full border-4 border-card bg-muted shadow-lg sm:h-36 sm:w-36";
  return onClick ? (
    <button type="button" onClick={onClick} className={`${className} transition-colors hover:bg-muted/80`}>
      {children}
    </button>
  ) : (
    <div className={className}>{children}</div>
  );
}

export default ProfileHeader;
