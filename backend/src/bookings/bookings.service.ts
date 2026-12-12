import type { EventRecord, EventRepository } from '../events/events.service';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingRecord {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  /** Ticket price at the time of booking multiplied by the number of tickets. */
  totalPrice: number;
  /** ISO 8601 UTC. */
  bookedAt: string;
  status: BookingStatus;
}

export type NewBooking = Omit<BookingRecord, 'id'>;

/** A booking together with the event details a customer needs to see. */
export interface BookingView extends BookingRecord {
  event: Pick<EventRecord, 'id' | 'code' | 'name' | 'venue' | 'startsAt'> | null;
  canCancel: boolean;
}

export interface BookingRepository {
  /** Atomically takes the seats and stores the booking. Returns null if the seats ran out. */
  createIfSeatsAvailable(booking: NewBooking): Promise<BookingRecord | null>;
  findById(id: number): Promise<BookingRecord | null>;
  /** Newest first. */
  findByUser(userId: number): Promise<BookingRecord[]>;
  /** Atomically marks a confirmed booking as cancelled and returns its seats. False if it was not confirmed. */
  cancelAndRestoreSeats(booking: BookingRecord): Promise<boolean>;
}

export class BookingsService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async book(_userId: number, _eventId: number, _tickets: number): Promise<BookingRecord> {
    throw new Error('Not implemented');
  }

  async listForUser(_userId: number): Promise<BookingView[]> {
    throw new Error('Not implemented');
  }

  async cancel(_userId: number, _bookingId: number): Promise<BookingRecord> {
    throw new Error('Not implemented');
  }
}
