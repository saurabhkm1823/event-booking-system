import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';

export interface EventDetails {
  code: string;
  name: string;
  venue: string;
  category: string;
  /** Start date and time, ISO 8601. */
  startsAt: string;
  price: number;
}

export interface NewEvent extends EventDetails {
  seatsAvailable: number;
}

export interface EventRecord extends NewEvent {
  id: number;
}

export interface SearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

/** Storage contract, so the service does not depend on a specific database. */
export interface EventRepository {
  findById(id: number): Promise<EventRecord | null>;
  findByCode(code: string): Promise<EventRecord | null>;
  /** Events starting after `now` (ISO string) that match the filters, soonest first. */
  findUpcoming(now: string, filters?: SearchFilters): Promise<EventRecord[]>;
  save(event: NewEvent | EventRecord): Promise<EventRecord>;
  delete(id: number): Promise<void>;
}

/** Normalises any valid date string to UTC ISO format, so text comparison matches time order. */
function toUtcIso(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new BadRequestException('Invalid date and time');
  return date.toISOString();
}

export class EventsService {
  constructor(private readonly events: EventRepository) {}

  async create(input: NewEvent): Promise<EventRecord> {
    await this.assertCodeIsFree(input.code);
    return this.events.save({ ...input, startsAt: toUtcIso(input.startsAt) });
  }

  /** Upcoming events only, optionally narrowed by search filters. */
  findUpcoming(filters: SearchFilters = {}): Promise<EventRecord[]> {
    const normalised = {
      ...filters,
      from: filters.from ? toUtcIso(filters.from) : undefined,
      to: filters.to ? toUtcIso(filters.to) : undefined,
    };
    return this.events.findUpcoming(new Date().toISOString(), normalised);
  }

  /** Updates details only; seats change through addSeats and bookings. */
  async update(id: number, details: EventDetails): Promise<EventRecord> {
    const existing = await this.requireEvent(id);
    await this.assertCodeIsFree(details.code, id);
    return this.events.save({
      ...existing,
      ...details,
      startsAt: toUtcIso(details.startsAt),
    });
  }

  async remove(id: number): Promise<void> {
    await this.requireEvent(id);
    await this.events.delete(id);
  }

  async addSeats(id: number, seats: number): Promise<EventRecord> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new BadRequestException('Seats to add must be a whole number of at least 1');
    }
    const event = await this.requireEvent(id);
    return this.events.save({ ...event, seatsAvailable: event.seatsAvailable + seats });
  }

  private async requireEvent(id: number): Promise<EventRecord> {
    const event = await this.events.findById(id);
    if (!event) throw new NotFoundException(`Event ${id} not found`);
    return event;
  }

  /** Event codes are unique; `ownId` lets an event keep its own code when updated. */
  private async assertCodeIsFree(code: string, ownId?: number): Promise<void> {
    const clash = await this.events.findByCode(code);
    if (clash && clash.id !== ownId) throw new ConflictException(`Event code ${code} already exists`);
  }
}
