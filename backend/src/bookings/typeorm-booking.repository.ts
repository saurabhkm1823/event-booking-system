import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../events/event.entity';
import { BookingEntity } from './booking.entity';
import type { BookingRecord, BookingRepository, NewBooking } from './bookings.service';

/**
 * Seat changes are single conditional UPDATE statements, which SQLite runs atomically.
 * That is what stops two simultaneous bookings from taking the same last seat.
 */
@Injectable()
export class TypeOrmBookingRepository implements BookingRepository {
  constructor(
    @InjectRepository(BookingEntity) private readonly bookings: Repository<BookingEntity>,
    @InjectRepository(EventEntity) private readonly events: Repository<EventEntity>,
  ) {}

  async createIfSeatsAvailable(booking: NewBooking): Promise<BookingRecord | null> {
    const tickets = Math.trunc(booking.tickets);
    const taken = await this.events
      .createQueryBuilder()
      .update(EventEntity)
      .set({ seatsAvailable: () => `seatsAvailable - ${tickets}` })
      .where('id = :id AND seatsAvailable >= :tickets', { id: booking.eventId, tickets })
      .execute();
    if (!taken.affected) return null;

    try {
      return await this.bookings.save(this.bookings.create(booking));
    } catch (error) {
      await this.restoreSeats(booking.eventId, tickets); // do not lose seats if saving fails
      throw error;
    }
  }

  findById(id: number) {
    return this.bookings.findOneBy({ id });
  }

  findByUser(userId: number) {
    return this.bookings.find({ where: { userId }, order: { bookedAt: 'DESC', id: 'DESC' } });
  }

  async cancelAndRestoreSeats(booking: BookingRecord): Promise<boolean> {
    const cancelled = await this.bookings
      .createQueryBuilder()
      .update(BookingEntity)
      .set({ status: 'cancelled' })
      .where("id = :id AND status = 'confirmed'", { id: booking.id })
      .execute();
    if (!cancelled.affected) return false;

    await this.restoreSeats(booking.eventId, Math.trunc(booking.tickets));
    return true;
  }

  private async restoreSeats(eventId: number, tickets: number) {
    await this.events
      .createQueryBuilder()
      .update(EventEntity)
      .set({ seatsAvailable: () => `seatsAvailable + ${tickets}` })
      .where('id = :id', { id: eventId })
      .execute();
  }
}
