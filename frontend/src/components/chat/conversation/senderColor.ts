const SENDER_COLORS = ["#e05c7a", "#e07a5f", "#3d405b", "#81b29a", "#f2cc8f", "#6a4c93", "#1982c4", "#8ac926"];

/** A stable colour per sender so each group member's avatar and name are easy to tell apart. */
export function getSenderColor(senderId: string): string {
  let hash = 0;
  for (let i = 0; i < senderId.length; i++) {
    hash = senderId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return SENDER_COLORS[Math.abs(hash) % SENDER_COLORS.length];
}
