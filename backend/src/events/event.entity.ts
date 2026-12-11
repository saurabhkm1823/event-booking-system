import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { EventRecord } from './events.service';

@Entity('events')
export class EventEntity implements EventRecord {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'text', unique: true })
  code!: string;

  @Column({ type: 'text' })
  name!: string;

  @Column({ type: 'text' })
  venue!: string;

  @Column({ type: 'text' })
  category!: string;

  /** UTC ISO string, so SQL text comparison matches time order. */
  @Column({ type: 'text' })
  startsAt!: string;

  @Column({ type: 'real' })
  price!: number;

  @Column({ type: 'integer' })
  seatsAvailable!: number;
}
