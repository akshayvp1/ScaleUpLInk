const SIZES = {
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
};

interface ChatAvatarProps {
  initials: string;
  src?: string | null;
  /** Shows the online/offline dot when defined. */
  online?: boolean;
  size?: keyof typeof SIZES;
  /** Background for the initials (defaults to the brand colour). */
  color?: string;
}

/** Round profile photo, or initials on a coloured circle, with an optional presence dot. */
export function ChatAvatar({ initials, src, online, size = "md", color = "var(--primary)" }: ChatAvatarProps) {
  return (
    <div className="relative shrink-0">
      {src ? (
        <img src={src} alt={initials} className={`${SIZES[size]} rounded-full object-cover`} />
      ) : (
        <div
          className={`${SIZES[size]} rounded-full flex items-center justify-center font-bold text-white`}
          style={{ backgroundColor: color }}
        >
          {initials}
        </div>
      )}
      {online !== undefined && (
        <span
          className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-card ${online ? "bg-success" : "bg-muted"}`}
        />
      )}
    </div>
  );
}
