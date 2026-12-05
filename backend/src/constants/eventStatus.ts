/**
 * Event lifecycle:
 *   pending  -> created by a user, waiting for admin review
 *   approve  -> approved by an admin and visible to everyone (value kept for existing data)
 *   rejected -> declined by an admin (see `rejectionReason`)
 *   cancelled-> withdrawn / taken down
 *   completed-> approved event whose end time has passed (set by the scheduler)
 */
export const EVENT_STATUS = {
  PENDING: "pending",
  APPROVED: "approve",
  REJECTED: "rejected",
  CANCELLED: "cancelled",
  COMPLETED: "completed",
} as const;

export type EventStatus = (typeof EVENT_STATUS)[keyof typeof EVENT_STATUS];

export const EVENT_STATUSES: EventStatus[] = Object.values(EVENT_STATUS);
