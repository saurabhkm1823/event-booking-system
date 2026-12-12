import { InMemoryEventRepository } from '../events/in-memory-event.repository';
import { BookingRecord, BookingRepository, NewBooking } from './bookings.service';

/** Fake repository for unit tests. It shares the fake event store so seat counts stay in step. */
export class InMemoryBookingRepository implements BookingRepository {
  private rows: BookingRecord[] = [];
  private nextId = 1;

  constructor(private readonly events: InMemoryEventRepository) {}

  async createIfSeatsAvailable(booking: NewBooking) {
    const event = await this.events.findById(booking.eventId);
    if (!event || event.seatsAvailable < booking.tickets) return null;
    await this.events.save({ ...event, seatsAvailable: event.seatsAvailable - booking.tickets });
    const created: BookingRecord = { ...booking, id: this.nextId++ };
    this.rows.push(created);
    return { ...created };
  }

  async findById(id: number) {
    const row = this.rows.find((r) => r.id === id);
    return row ? { ...row } : null;
  }

  async findByUser(userId: number) {
    return this.rows.filter((r) => r.userId === userId).map((r) => ({ ...r })).reverse();
  }

  async cancelAndRestoreSeats(booking: BookingRecord) {
    const row = this.rows.find((r) => r.id === booking.id);
    if (!row || row.status !== 'confirmed') return false;
    row.status = 'cancelled';
    const event = await this.events.findById(row.eventId);
    if (event) await this.events.save({ ...event, seatsAvailable: event.seatsAvailable + row.tickets });
    return true;
  }
}
