import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { EventEntity } from '../events/event.entity';
import { EventsModule } from '../events/events.module';
import { TypeOrmEventRepository } from '../events/typeorm-event.repository';
import { BookingEntity } from './booking.entity';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { TypeOrmBookingRepository } from './typeorm-booking.repository';

@Module({
  imports: [TypeOrmModule.forFeature([BookingEntity, EventEntity]), AuthModule, EventsModule],
  controllers: [BookingsController],
  providers: [
    TypeOrmBookingRepository,
    {
      provide: BookingsService,
      inject: [TypeOrmEventRepository, TypeOrmBookingRepository],
      useFactory: (events: TypeOrmEventRepository, bookings: TypeOrmBookingRepository) =>
        new BookingsService(events, bookings),
    },
  ],
})
export class BookingsModule {}
