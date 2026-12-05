import { FilterQuery } from "mongoose";
import { EventDocument, ICreateEventDTO } from "../../../interfaces/IEvent";

export interface PopulatedEvent extends Omit<EventDocument, "user_id"> {
  user_id: { _id: { toString(): string }; name?: string; profileImage?: string } | null;
}

export default interface IEventRepository {
  createEvent(currentUserId: string, data: ICreateEventDTO): Promise<EventDocument>;
  find(filter: FilterQuery<EventDocument>, sort?: Record<string, 1 | -1>): Promise<PopulatedEvent[]>;
  findById(eventId: string): Promise<PopulatedEvent | null>;
  findPaidEventIds(userId: string): Promise<string[]>;
  markCompleted(eventIds: string[]): Promise<number>;
}
