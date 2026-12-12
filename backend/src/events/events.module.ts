import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { EventEntity } from './event.entity';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { TypeOrmEventRepository } from './typeorm-event.repository';

@Module({
  imports: [TypeOrmModule.forFeature([EventEntity]), AuthModule],
  controllers: [EventsController],
  providers: [
    TypeOrmEventRepository,
    {
      provide: EventsService,
      inject: [TypeOrmEventRepository],
      useFactory: (repo: TypeOrmEventRepository) => new EventsService(repo),
    },
  ],
  exports: [EventsService, TypeOrmEventRepository],
})
export class EventsModule {}
