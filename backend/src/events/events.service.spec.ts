import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { EventsService, NewEvent } from './events.service';
import { InMemoryEventRepository } from './in-memory-event.repository';

const rockNight: NewEvent = {
  code: 'ROCK-1',
  name: 'Rock Night',
  venue: 'Arena',
  category: 'concert',
  startsAt: '2030-01-01T18:00:00.000Z',
  price: 50,
  seatsAvailable: 100,
};

describe('EventsService', () => {
  let service: EventsService;

  beforeEach(() => {
    service = new EventsService(new InMemoryEventRepository());
  });

  it('creates an event and returns it with an id', async () => {
    await expect(service.create(rockNight)).resolves.toEqual({ ...rockNight, id: 1 });
  });

  it('rejects a duplicate event code', async () => {
    await service.create(rockNight);

    await expect(service.create({ ...rockNight, name: 'Other' })).rejects.toThrow(ConflictException);
  });

  it('stores the start time as UTC ISO format', async () => {
    const created = await service.create({ ...rockNight, startsAt: '2030-01-01T23:30:00+05:30' });

    expect(created.startsAt).toBe('2030-01-01T18:00:00.000Z');
  });

  it('updates event details but keeps the seat count', async () => {
    await service.create(rockNight);
    const { seatsAvailable: _ignored, ...details } = rockNight;

    const updated = await service.update(1, { ...details, name: 'Rock Night 2', price: 60 });

    expect(updated).toMatchObject({ id: 1, name: 'Rock Night 2', price: 60, seatsAvailable: 100 });
  });

  it('allows an update that keeps the same event code', async () => {
    await service.create(rockNight);

    await expect(service.update(1, { ...rockNight })).resolves.toMatchObject({ code: 'ROCK-1' });
  });

  it("rejects an update that takes another event's code", async () => {
    await service.create(rockNight);
    await service.create({ ...rockNight, code: 'JAZZ-1' });

    await expect(service.update(2, { ...rockNight })).rejects.toThrow(ConflictException);
  });

  it('throws NotFound for an unknown event on update, delete and add seats', async () => {
    await expect(service.update(99, { ...rockNight })).rejects.toThrow(NotFoundException);
    await expect(service.remove(99)).rejects.toThrow(NotFoundException);
    await expect(service.addSeats(99, 5)).rejects.toThrow(NotFoundException);
  });

  it('deletes an event', async () => {
    await service.create(rockNight);

    await service.remove(1);

    await expect(service.findUpcoming()).resolves.toEqual([]);
  });

  it('adds seats to an event', async () => {
    await service.create(rockNight);

    await expect(service.addSeats(1, 50)).resolves.toMatchObject({ seatsAvailable: 150 });
  });

  it.each([0, -5, 1.5])('rejects adding %p seats and leaves the count unchanged', async (seats) => {
    await service.create(rockNight);

    await expect(service.addSeats(1, seats)).rejects.toThrow(BadRequestException);
    await expect(service.addSeats(1, 1)).resolves.toMatchObject({ seatsAvailable: 101 });
  });
});
