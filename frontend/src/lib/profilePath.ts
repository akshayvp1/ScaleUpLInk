/** Route to someone's profile; your own id goes to your editable profile page. */
export function profilePath(userId: string, currentUserId?: string | null): string {
  return currentUserId && userId === currentUserId ? "/profile" : `/profile/${userId}`;
}

/** Pulls an id out of a raw id string or a populated `{ _id }` / `{ id }` object. */
export function userIdOf(user: unknown): string | null {
  if (!user) return null;
  if (typeof user === "string") return user;
  if (typeof user === "object") {
    const record = user as { _id?: unknown; id?: unknown };
    const id = record._id ?? record.id;
    return id ? String(id) : null;
  }
  return null;
}
