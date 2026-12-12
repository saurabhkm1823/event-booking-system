import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { BookingsModule } from './bookings/bookings.module';
import { EventsModule } from './events/events.module';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'better-sqlite3' as const,
        database: process.env.DB_PATH ?? 'database.sqlite',
        autoLoadEntities: true,
        synchronize: true, // creates tables automatically; use migrations in production
      }),
    }),
    AuthModule,
    EventsModule,
    BookingsModule,
  ],
})
export class AppModule {}
