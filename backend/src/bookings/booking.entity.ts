import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import type { BookingRecord, BookingStatus } from './bookings.service';

@Entity('bookings')
export class BookingEntity implements BookingRecord {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ type: 'integer' })
  userId!: number;

  @Index()
  @Column({ type: 'integer' })
  eventId!: number;

  @Column({ type: 'integer' })
  tickets!: number;

  @Column({ type: 'real' })
  totalPrice!: number;

  @Column({ type: 'text' })
  bookedAt!: string;

  @Column({ type: 'text' })
  status!: BookingStatus;
}
