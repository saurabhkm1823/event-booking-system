import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { EventRecord } from '../events/events.service';
import { InMemoryEventRepository } from '../events/in-memory-event.repository';
import { BookingsService } from './bookings.service';
import { InMemoryBookingRepository } from './in-memory-booking.repository';

const NOW = new Date('2030-01-10T12:00:00.000Z');
const ASHA = 1;
const RAVI = 2;

describe('BookingsService', () => {
  let events: InMemoryEventRepository;
  let service: BookingsService;
  let event: EventRecord;
  let now: Date;

  const seatsLeft = async () => (await events.findById(event.id))!.seatsAvailable;

  beforeEach(async () => {
    now = NOW;
    events = new InMemoryEventRepository();
    service = new BookingsService(events, new InMemoryBookingRepository(events), () => now);
    event = await events.save({
      code: 'ROCK-1',
      name: 'Rock Night',
      venue: 'Arena',
      category: 'concert',
      startsAt: '2030-02-01T18:00:00.000Z',
      price: 50,
      seatsAvailable: 10,
    });
  });

  describe('book', () => {
    it('stores a confirmed booking with the total price and booking time', async () => {
      const booking = await service.book(ASHA, event.id, 3);

      expect(booking).toEqual({
        id: 1,
        userId: ASHA,
        eventId: event.id,
        tickets: 3,
        totalPrice: 150,
        bookedAt: NOW.toISOString(),
        status: 'confirmed',
      });
    });

    it('reduces the seats available by the number of tickets', async () => {
      await service.book(ASHA, event.id, 3);

      expect(await seatsLeft()).toBe(7);
    });

    it('keeps the price paid even if the ticket price changes later', async () => {
      const booking = await service.book(ASHA, event.id, 2);
      await events.save({ ...event, price: 500, seatsAvailable: 8 });

      const [mine] = await service.listForUser(ASHA);

      expect(mine.id).toBe(booking.id);
      expect(mine.totalPrice).toBe(100);
    });

    it('allows booking exactly the seats that are left', async () => {
      await expect(service.book(ASHA, event.id, 10)).resolves.toMatchObject({ tickets: 10 });
      expect(await seatsLeft()).toBe(0);
    });

    it.each([0, -1, 1.5, Number.NaN])('rejects %p tickets and leaves seats unchanged', async (tickets) => {
      await expect(service.book(ASHA, event.id, tickets)).rejects.toThrow(BadRequestException);
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects more tickets than seats available and leaves seats unchanged', async () => {
      await expect(service.book(ASHA, event.id, 11)).rejects.toThrow(/10 seat/);
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects an event that has already started, including the exact start time', async () => {
      now = new Date('2030-02-01T18:00:00.000Z');

      await expect(service.book(ASHA, event.id, 1)).rejects.toThrow(BadRequestException);
      expect(await seatsLeft()).toBe(10);
    });

    it('throws NotFound for an unknown event', async () => {
      await expect(service.book(ASHA, 99, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('listForUser', () => {
    it("returns only the user's own bookings, newest first, with event details", async () => {
      await service.book(ASHA, event.id, 1);
      await service.book(RAVI, event.id, 1);
      await service.book(ASHA, event.id, 2);

      const mine = await service.listForUser(ASHA);

      expect(mine.map((b) => b.tickets)).toEqual([2, 1]);
      expect(mine[0].event).toMatchObject({ name: 'Rock Night', venue: 'Arena' });
      expect(mine[0].canCancel).toBe(true);
    });

    it('marks cancelled bookings and started events as not cancellable', async () => {
      const first = await service.book(ASHA, event.id, 1);
      await service.book(ASHA, event.id, 1);
      await service.cancel(ASHA, first.id);

      const [second, cancelled] = await service.listForUser(ASHA);
      expect(cancelled.canCancel).toBe(false);
      expect(second.canCancel).toBe(true);

      now = new Date('2030-02-02T00:00:00.000Z');
      const [afterStart] = await service.listForUser(ASHA);
      expect(afterStart.canCancel).toBe(false);
    });
  });

  describe('cancel', () => {
    it('marks the booking cancelled and returns its tickets to the seats', async () => {
      const booking = await service.book(ASHA, event.id, 4);

      const cancelled = await service.cancel(ASHA, booking.id);

      expect(cancelled.status).toBe('cancelled');
      expect(await seatsLeft()).toBe(10);
    });

    it("does not let one user cancel another user's booking", async () => {
      const booking = await service.book(ASHA, event.id, 4);

      await expect(service.cancel(RAVI, booking.id)).rejects.toThrow(ForbiddenException);
      expect(await seatsLeft()).toBe(6);
    });

    it('does not allow cancelling twice, and returns the seats only once', async () => {
      const booking = await service.book(ASHA, event.id, 4);
      await service.cancel(ASHA, booking.id);

      await expect(service.cancel(ASHA, booking.id)).rejects.toThrow(ConflictException);
      expect(await seatsLeft()).toBe(10);
    });

    it('does not allow cancelling once the event has started', async () => {
      const booking = await service.book(ASHA, event.id, 4);
      now = new Date('2030-02-01T18:00:00.000Z');

      await expect(service.cancel(ASHA, booking.id)).rejects.toThrow(BadRequestException);
      expect(await seatsLeft()).toBe(6);
    });

    it('throws NotFound for an unknown booking', async () => {
      await expect(service.cancel(ASHA, 99)).rejects.toThrow(NotFoundException);
    });
  });
});
