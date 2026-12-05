import { Model } from "mongoose";
import { NormalizedChatMessagePayload } from "../../interfaces/IMessage";
import { EventDocument } from "../../interfaces/IEvent";
import { IPostRepository } from "../../repositories/post/interface/IPostRepository";

const EVENT_PREVIEW_FIELDS = "eventStatus eventTitle mainBanner startDate startTime venueName city";

/**
 * For shared posts/events, copies a server-side preview (title, image, …) into
 * the message so clients never trust preview data sent by the sender.
 * Throws when the post is missing or the event isn't approved.
 */
export async function attachSharedContentPreview(
  payload: NormalizedChatMessagePayload,
  postRepository: IPostRepository,
  eventModel: Model<EventDocument>
): Promise<NormalizedChatMessagePayload> {
  if (payload.type === "post" && payload.postId) {
    const preview = await postRepository.getSharePreview(payload.postId);
    if (!preview) throw new Error("Post not found");
    payload = { ...payload, ...preview };
  }

  if (payload.type === "event" && payload.eventId) {
    const event = await eventModel.findById(payload.eventId).select(EVENT_PREVIEW_FIELDS).lean();
    if (!event || event.eventStatus !== "approve") {
      throw new Error("Event not found or not available to share");
    }
    payload = {
      ...payload,
      eventTitle: event.eventTitle,
      eventImage: event.mainBanner,
      eventStartDate: new Date(event.startDate).toISOString(),
      eventStartTime: event.startTime,
      eventVenue: event.venueName,
      eventCity: event.city,
    };
  }

  return payload;
}
