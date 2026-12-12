import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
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

const roundToCents = (amount: number) => Math.round(amount * 100) / 100;

export class BookingsService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async book(userId: number, eventId: number, tickets: number): Promise<BookingRecord> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new BadRequestException('Tickets must be a whole number of at least 1');
    }
    const event = await this.events.findById(eventId);
    if (!event) throw new NotFoundException(`Event ${eventId} not found`);
    if (this.hasStarted(event)) throw new BadRequestException('This event has already started');
    if (tickets > event.seatsAvailable) {
      throw new BadRequestException(`Only ${event.seatsAvailable} seat(s) available`);
    }

    // The check above gives a friendly message; the repository re-checks atomically,
    // so two simultaneous bookings can never take the same last seat.
    const booking = await this.bookings.createIfSeatsAvailable({
      userId,
      eventId,
      tickets,
      totalPrice: roundToCents(event.price * tickets),
      bookedAt: this.clock().toISOString(),
      status: 'confirmed',
    });
    if (!booking) throw new ConflictException('Those seats were just taken, please try again');
    return booking;
  }

  async listForUser(userId: number): Promise<BookingView[]> {
    const bookings = await this.bookings.findByUser(userId);
    return Promise.all(
      bookings.map(async (booking) => {
        const event = await this.events.findById(booking.eventId);
        return {
          ...booking,
          event: event
            ? { id: event.id, code: event.code, name: event.name, venue: event.venue, startsAt: event.startsAt }
            : null,
          canCancel: booking.status === 'confirmed' && !(event && this.hasStarted(event)),
        };
      }),
    );
  }

  async cancel(userId: number, bookingId: number): Promise<BookingRecord> {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw new NotFoundException(`Booking ${bookingId} not found`);
    if (booking.userId !== userId) throw new ForbiddenException('You can only cancel your own bookings');
    if (booking.status === 'cancelled') throw new ConflictException('This booking is already cancelled');

    const event = await this.events.findById(booking.eventId);
    if (event && this.hasStarted(event)) {
      throw new BadRequestException('A booking cannot be cancelled after the event has started');
    }

    // Returns false if a parallel request cancelled it first, so seats are never returned twice.
    if (!(await this.bookings.cancelAndRestoreSeats(booking))) {
      throw new ConflictException('This booking is already cancelled');
    }
    return { ...booking, status: 'cancelled' };
  }

  private hasStarted(event: EventRecord): boolean {
    return new Date(event.startsAt) <= this.clock();
  }
}
