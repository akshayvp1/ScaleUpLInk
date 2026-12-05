/** One unacknowledged send, kept so a failed message can be retried. */
export interface OutboxEntry<P> {
  /** The conversation it was sent to (receiver id or group id). */
  scope: string;
  payload: P;
}

/** In-memory store of sent-but-unconfirmed messages, keyed by their unique tempId. */
export function createOutbox<P>() {
  const entries = new Map<string, OutboxEntry<P>>();
  return {
    put(tempId: string, entry: OutboxEntry<P>) {
      entries.set(tempId, entry);
    },
    /** Removes and returns the entry (used by retry). */
    take(tempId: string): OutboxEntry<P> | undefined {
      const entry = entries.get(tempId);
      entries.delete(tempId);
      return entry;
    },
    /** The server confirmed the message: nothing left to retry. */
    settle(tempId: string | undefined) {
      if (tempId) entries.delete(tempId);
    },
  };
}

export type Outbox<P> = ReturnType<typeof createOutbox<P>>;
