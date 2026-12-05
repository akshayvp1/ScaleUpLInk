import type { AppDispatch } from "../../../redux/app/store";
import { sendDirectMessage, waitForDirectAck, type DirectPayload } from "../outbox/directOutbox";

export interface ShareEventSummary {
  id: string;
  title: string;
  image?: string;
  startDate?: string | Date;
  startTime?: string;
  venue?: string;
  city?: string;
}

interface ShareEventOptions {
  dispatch: AppDispatch;
  event: ShareEventSummary;
  receiverIds: string[];
  senderId: string | null;
  /** The DM open in the chat screen, so its optimistic bubble can be shown. */
  openContactId: string | null;
}

function toIsoDate(value?: string | Date): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/**
 * Sends the event card to each receiver as a normal DM: every send gets its own tempId and
 * goes through the shared outbox (send timeout, "tap to retry"). Resolves with how many were
 * delivered, or rejects with the first error when none were.
 */
export async function shareEventToChat({ dispatch, event, receiverIds, senderId, openContactId }: ShareEventOptions): Promise<number> {
  const payload: DirectPayload = {
    type: "event",
    text: "",
    eventId: event.id,
    eventTitle: event.title,
    eventImage: event.image,
    eventStartDate: toIsoDate(event.startDate),
    eventStartTime: event.startTime,
    eventVenue: event.venue,
    eventCity: event.city,
  };

  const results = await Promise.allSettled(
    receiverIds.map((receiverId) => {
      const tempId = sendDirectMessage({
        dispatch,
        senderId: senderId ?? "",
        receiverId,
        payload,
        showOptimistic: Boolean(senderId) && openContactId === receiverId,
      });
      return waitForDirectAck(tempId);
    })
  );

  const sharedCount = results.filter((result) => result.status === "fulfilled").length;
  if (sharedCount === 0) {
    const failure = results.find((result): result is PromiseRejectedResult => result.status === "rejected");
    throw failure?.reason instanceof Error
      ? failure.reason
      : new Error("You can only share events with people you are connected with.");
  }
  return sharedCount;
}
