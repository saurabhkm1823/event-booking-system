import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { AddSeatsDto, CreateEventDto, SearchEventsDto, UpdateEventDto } from './event.dto';
import { EventsService } from './events.service';

@Controller('events')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Post()
  @Roles('admin')
  create(@Body() dto: CreateEventDto) {
    return this.events.create(dto);
  }

  @Get()
  list() {
    return this.events.findUpcoming();
  }

  @Get('search')
  search(@Query() filters: SearchEventsDto) {
    return this.events.findUpcoming(filters);
  }

  @Put(':id')
  @Roles('admin')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateEventDto) {
    return this.events.update(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.events.remove(id);
  }

  @Post(':id/add-seats')
  @Roles('admin')
  @HttpCode(200)
  addSeats(@Param('id', ParseIntPipe) id: number, @Body() dto: AddSeatsDto) {
    return this.events.addSeats(id, dto.seats);
  }
}
