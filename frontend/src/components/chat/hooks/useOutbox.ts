import type { UnknownAction } from "@reduxjs/toolkit";
import { useAppDispatch } from "../../../redux/hooks";
import type { Outbox } from "../outbox/outboxStore";

interface UseOutboxOptions<P> {
  outbox: Outbox<P>;
  /** The open conversation (receiver or group id); retries only go to the same one. */
  scope: string | null;
  /** Sends a payload (creates a fresh tempId, optimistic bubble and timeout). */
  send: (payload: P) => void;
  /** Redux action creator that removes a message by tempId. */
  removeAction: (tempId: string) => UnknownAction;
}

/** Retry for failed optimistic messages: drop the failed bubble and send its payload again. */
export function useOutbox<P>({ outbox, scope, send, removeAction }: UseOutboxOptions<P>) {
  const dispatch = useAppDispatch();

  const retry = (message: { _id: string; tempId?: string }) => {
    const tempId = message.tempId ?? message._id;
    const entry = outbox.take(tempId);
    dispatch(removeAction(tempId));
    if (entry && entry.scope === scope) send(entry.payload);
  };

  return { send, retry };
}
