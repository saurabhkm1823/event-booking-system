import { Type } from 'class-transformer';
import { IsInt, IsISO8601, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class EventDetailsDto {
  @IsString() @IsNotEmpty() @MaxLength(32)
  code!: string;

  @IsString() @IsNotEmpty() @MaxLength(120)
  name!: string;

  @IsString() @IsNotEmpty() @MaxLength(120)
  venue!: string;

  /** Free text, for example concert, conference, sports or theatre. */
  @IsString() @IsNotEmpty() @MaxLength(40)
  category!: string;

  @IsISO8601()
  startsAt!: string;

  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0)
  price!: number;
}

export class CreateEventDto extends EventDetailsDto {
  @IsInt() @Min(0)
  seatsAvailable!: number;
}

/** Seats are not editable here; admins use add-seats and customers use bookings. */
export class UpdateEventDto extends EventDetailsDto {}

export class AddSeatsDto {
  @IsInt() @Min(1)
  seats!: number;
}

export class SearchEventsDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() venue?: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsISO8601() from?: string;
  @IsOptional() @IsISO8601() to?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) minPrice?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(1_000_000) maxPrice?: number;
}
