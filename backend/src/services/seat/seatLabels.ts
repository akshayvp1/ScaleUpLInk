/** Trims, drops non-strings/empties and de-duplicates seat labels, keeping order. */
export const uniqueSeatLabels = (seatLabels: unknown): string[] => {
  const seen = new Set<string>();
  const result: string[] = [];
  if (!Array.isArray(seatLabels)) return result;

  for (const label of seatLabels) {
    if (typeof label !== "string") continue;
    const trimmed = label.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }

  return result;
};

/** True when both lists contain exactly the same labels (order-insensitive). */
export const sameSeatSet = (a: string[], b: string[]): boolean => {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((label) => set.has(label));
};
