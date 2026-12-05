import { inject, injectable } from "tsyringe";
import { FilterQuery, Types } from "mongoose";

import { AdminListQuery, IAdminManageService } from "./interface/IAdminManageService";
import { IAdminManageRepository } from "../../repositories/admin/interface/IAdminManageRepository";
import { IPostRepository } from "../../repositories/post/interface/IPostRepository";
import { IUser } from "../../interfaces/IUser";
import { IPost } from "../../interfaces/IPost";
import { EventDocument } from "../../interfaces/IEvent";
import { EVENT_STATUS, EVENT_STATUSES, EventStatus } from "../../constants/eventStatus";
import { hasEventEnded } from "../../utils/eventValidation";
import { BadRequestError, NotFoundError } from "../../utils/error";
import { escapeRegex, toPaginated } from "../../utils/pagination";

const assertObjectId = (value: string, label: string): string => {
  if (!Types.ObjectId.isValid(value)) throw new BadRequestError(`Invalid ${label}`);
  return value;
};

const searchRegex = (search?: string) => (search ? new RegExp(escapeRegex(search), "i") : undefined);

@injectable()
class AdminManageService implements IAdminManageService {
  constructor(
    @inject("AdminManageRepository") private readonly adminRepository: IAdminManageRepository,
    @inject("PostRepository") private readonly postRepository: IPostRepository
  ) {}

  getStats() {
    return this.adminRepository.getStats();
  }

  // ---------------------------------------------------------------- users

  async listUsers(query: AdminListQuery) {
    const filter: FilterQuery<IUser> = { role: { $ne: "admin" } };
    if (query.role === "entrepreneur" || query.role === "investor") filter.role = query.role;
    if (query.status === "active") filter.isActive = { $ne: false };
    if (query.status === "blocked") filter.isActive = false;
    if (query.status === "premium") filter["subscription.currentPeriodEnd"] = { $gt: new Date() };

    const regex = searchRegex(query.search);
    if (regex) filter.$or = [{ name: regex }, { email: regex }];

    const { items, total } = await this.adminRepository.listUsers(filter, query);
    return toPaginated(items, total, query);
  }

  async setUserBlocked(userId: string, blocked: boolean): Promise<void> {
    const user = await this.adminRepository.setUserActive(assertObjectId(userId, "user id"), !blocked);
    if (!user) throw new NotFoundError("User not found");
  }

  // --------------------------------------------------------------- events

  async listEvents(query: AdminListQuery) {
    const filter: FilterQuery<EventDocument> = {};
    if (query.status && EVENT_STATUSES.includes(query.status as EventStatus)) filter.eventStatus = query.status;

    const regex = searchRegex(query.search);
    if (regex) filter.$or = [{ eventTitle: regex }, { city: regex }, { venueName: regex }];

    const { items, total } = await this.adminRepository.listEvents(filter, query);
    return toPaginated(items, total, query);
  }

  async approveEvent(eventId: string): Promise<void> {
    const event = await this.getEventOrThrow(eventId);
    if (event.eventStatus === EVENT_STATUS.APPROVED) return;
    if (event.eventStatus === EVENT_STATUS.COMPLETED) throw new BadRequestError("This event has already finished");
    if (hasEventEnded(event)) throw new BadRequestError("This event's date has already passed, so it can't be approved");

    await this.adminRepository.updateEventReview(eventId, {
      eventStatus: EVENT_STATUS.APPROVED,
      rejectionReason: undefined,
      reviewedAt: new Date(),
    });
  }

  async rejectEvent(eventId: string, reason: unknown): Promise<void> {
    const event = await this.getEventOrThrow(eventId);
    if (event.eventStatus === EVENT_STATUS.COMPLETED) throw new BadRequestError("Completed events can't be rejected");

    const cleanReason = typeof reason === "string" ? reason.trim().slice(0, 500) : "";
    await this.adminRepository.updateEventReview(eventId, {
      eventStatus: EVENT_STATUS.REJECTED,
      rejectionReason: cleanReason || "This event does not meet our community guidelines.",
      reviewedAt: new Date(),
    });
  }

  // ---------------------------------------------------------------- posts

  async listPosts(query: AdminListQuery) {
    const filter: FilterQuery<IPost> = {};
    if (query.status === "active" || query.status === "hidden") filter.status = query.status;

    const regex = searchRegex(query.search);
    if (regex) filter.$or = [{ content: regex }, { postTag: regex }];

    const { items, total } = await this.adminRepository.listPosts(filter, query);
    return toPaginated(items, total, query);
  }

  async setPostStatus(postId: string, status: unknown): Promise<void> {
    if (status !== "active" && status !== "hidden") throw new BadRequestError("Status must be active or hidden");
    const post = await this.adminRepository.setPostStatus(assertObjectId(postId, "post id"), status);
    if (!post) throw new NotFoundError("Post not found");
  }

  async deletePost(postId: string): Promise<void> {
    const deleted = await this.postRepository.deleteWithRelations(assertObjectId(postId, "post id"));
    if (!deleted) throw new NotFoundError("Post not found");
  }

  // -------------------------------------------------------------- stories

  async listStories(query: AdminListQuery) {
    const { items, total } = await this.adminRepository.listStories(query);
    return toPaginated(items, total, query);
  }

  async deleteStory(storyId: string): Promise<void> {
    const deleted = await this.adminRepository.deleteStory(assertObjectId(storyId, "story id"));
    if (!deleted) throw new NotFoundError("Story not found");
  }

  // -------------------------------------------------------- subscriptions

  async listSubscriptionPayments(query: AdminListQuery) {
    const { items, total } = await this.adminRepository.listSubscriptionPayments(query);
    return toPaginated(items, total, query);
  }

  private async getEventOrThrow(eventId: string): Promise<EventDocument> {
    const event = await this.adminRepository.findEventById(assertObjectId(eventId, "event id"));
    if (!event) throw new NotFoundError("Event not found");
    return event;
  }
}

export default AdminManageService;
