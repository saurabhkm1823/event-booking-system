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

export class EventsService {
  constructor(private readonly events: EventRepository) {}

  async create(_input: NewEvent): Promise<EventRecord> {
    throw new Error('Not implemented');
  }

  async findUpcoming(_filters: SearchFilters = {}): Promise<EventRecord[]> {
    throw new Error('Not implemented');
  }

  async update(_id: number, _details: EventDetails): Promise<EventRecord> {
    throw new Error('Not implemented');
  }

  async remove(_id: number): Promise<void> {
    throw new Error('Not implemented');
  }

  async addSeats(_id: number, _seats: number): Promise<EventRecord> {
    throw new Error('Not implemented');
  }
}
