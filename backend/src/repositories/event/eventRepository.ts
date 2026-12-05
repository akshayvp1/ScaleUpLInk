import { injectable, inject } from "tsyringe";
import { FilterQuery, Types } from "mongoose";

import IEventRepository, { PopulatedEvent } from "./interface/IEventRepository";
import { EventModel } from "../../models/eventModel";
import { BookingsModel } from "../../models/bookingModel";
import { EventDocument, ICreateEventDTO } from "../../interfaces/IEvent";
import { EVENT_STATUS } from "../../constants/eventStatus";

const HOST_FIELDS = "name username profileImage";

@injectable()
class EventRepository implements IEventRepository {
  constructor(
    @inject("EventModel") private readonly eventModel: typeof EventModel,
    @inject("BookingsModel") private readonly bookingsModel: typeof BookingsModel
  ) {}

  async createEvent(currentUserId: string, data: ICreateEventDTO): Promise<EventDocument> {
    return this.eventModel.create({ ...data, user_id: new Types.ObjectId(currentUserId) });
  }

  async find(
    filter: FilterQuery<EventDocument>,
    sort: Record<string, 1 | -1> = { startDate: 1 }
  ): Promise<PopulatedEvent[]> {
    return this.eventModel
      .find(filter)
      .sort(sort)
      .populate("user_id", HOST_FIELDS)
      .lean<PopulatedEvent[]>();
  }

  async findById(eventId: string): Promise<PopulatedEvent | null> {
    if (!Types.ObjectId.isValid(eventId)) return null;
    return this.eventModel.findById(eventId).populate("user_id", HOST_FIELDS).lean<PopulatedEvent>();
  }

  async findPaidEventIds(userId: string): Promise<string[]> {
    const eventIds = await this.bookingsModel.distinct("eventId", { paymentStatus: "paid", userId });
    return eventIds.map((id: unknown) => String(id));
  }

  async markCompleted(eventIds: string[]): Promise<number> {
    if (!eventIds.length) return 0;
    const result = await this.eventModel.updateMany(
      { _id: { $in: eventIds }, eventStatus: EVENT_STATUS.APPROVED },
      { $set: { eventStatus: EVENT_STATUS.COMPLETED } }
    );
    return result.modifiedCount;
  }
}

export default EventRepository;
