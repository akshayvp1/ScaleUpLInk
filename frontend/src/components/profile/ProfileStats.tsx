interface ProfileStatsProps {
  postsCount: number;
  connectionsCount: number;
  onConnectionsClick: () => void;
}

/** "N posts · N connections" chips; connections opens the list. */
export function ProfileStats({ postsCount, connectionsCount, onConnectionsClick }: ProfileStatsProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 md:justify-start">
      <div className="rounded-lg bg-muted/60 px-3 py-1.5">
        <span className="text-sm font-bold text-foreground">{postsCount}</span>
        <span className="ml-1 text-xs text-muted-foreground">posts</span>
      </div>
      <button
        type="button"
        className="rounded-lg bg-muted/60 px-3 py-1.5 transition-colors hover:bg-accent"
        onClick={onConnectionsClick}
      >
        <span className="text-sm font-bold text-foreground">{connectionsCount}</span>
        <span className="ml-1 text-xs text-muted-foreground">connections</span>
      </button>
    </div>
  );
}

export default ProfileStats;
