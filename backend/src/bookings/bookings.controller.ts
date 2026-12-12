import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthenticatedUser, JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BookTicketsDto } from './booking.dto';
import { BookingsService } from './bookings.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post('events/:id/book')
  book(@Param('id', ParseIntPipe) eventId: number, @Body() dto: BookTicketsDto, @CurrentUser() user: AuthenticatedUser) {
    return this.bookings.book(user.id, eventId, dto.tickets);
  }

  @Get('bookings/me')
  mine(@CurrentUser() user: AuthenticatedUser) {
    return this.bookings.listForUser(user.id);
  }

  @Post('bookings/:id/cancel')
  @HttpCode(200)
  cancel(@Param('id', ParseIntPipe) bookingId: number, @CurrentUser() user: AuthenticatedUser) {
    return this.bookings.cancel(user.id, bookingId);
  }
}
