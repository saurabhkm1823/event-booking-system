import { EventRecord, EventRepository, NewEvent } from './events.service';

/** Fake repository for unit tests, so service rules can be tested without a database. */
export class InMemoryEventRepository implements EventRepository {
  private rows: EventRecord[] = [];
  private nextId = 1;

  async findById(id: number) {
    const row = this.rows.find((r) => r.id === id);
    return row ? { ...row } : null;
  }

  async findByCode(code: string) {
    const row = this.rows.find((r) => r.code === code);
    return row ? { ...row } : null;
  }

  async findUpcoming(now: string) {
    return this.rows.filter((r) => r.startsAt > now).map((r) => ({ ...r }));
  }

  async save(event: NewEvent | EventRecord) {
    if ('id' in event) {
      this.rows = this.rows.map((r) => (r.id === event.id ? { ...event } : r));
      return { ...event };
    }
    const created: EventRecord = { ...event, id: this.nextId++ };
    this.rows.push(created);
    return { ...created };
  }

  async delete(id: number) {
    this.rows = this.rows.filter((r) => r.id !== id);
  }
}
