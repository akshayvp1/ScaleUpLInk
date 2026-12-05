const pad = (value: number) => value.toString().padStart(2, "0");

/** `mm:ss`, or `h:mm:ss` once the call passes an hour. */
export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

export function initials(name: string): string {
  return name.trim().substring(0, 2).toUpperCase() || "?";
}

export function gridClassFor(participantCount: number): string {
  if (participantCount <= 1) return "grid-cols-1";
  if (participantCount === 2) return "grid-cols-1 sm:grid-cols-2";
  return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
}
