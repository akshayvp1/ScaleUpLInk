import type { Seat } from "../../../services/seat/seatServics";

export interface CheckoutEvent {
  id: string;
  eventTitle: string;
  userName: string;
  userImage: string;
  eventDescription: string;
  eventType: "Conference" | "Concert" | "Workshop" | "Exhibition" | "Meetup" | "Party";
  startDate: Date;
  startTime: string;
  endingDate: Date;
  endingTime?: string;
  eventVisibility: "Public" | "Private";
  venueName: string;
  venueAddress?: string;
  city: string;
  ageRestriction: boolean;
  mainBanner: string;
  promotionalImage?: string;
  createdAt?: string;
  updatedAt?: string;
  capacity?: number;
}

/** Router state handed over by the event modal after seats are held. */
export interface CheckoutState {
  event: CheckoutEvent;
  selectedSeats: Seat[];
  totalPrice: number;
}

export const hasSelectedSeats = (state: CheckoutState | undefined): state is CheckoutState =>
  !!state && !!state.event && !!state.selectedSeats && state.selectedSeats.length > 0;
