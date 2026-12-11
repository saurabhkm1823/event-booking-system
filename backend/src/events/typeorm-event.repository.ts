import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from './event.entity';
import type { EventRecord, EventRepository, NewEvent, SearchFilters } from './events.service';

/** Database-backed implementation of the EventRepository contract. */
@Injectable()
export class TypeOrmEventRepository implements EventRepository {
  constructor(@InjectRepository(EventEntity) private readonly repo: Repository<EventEntity>) {}

  findById(id: number) {
    return this.repo.findOneBy({ id });
  }

  findByCode(code: string) {
    return this.repo.findOneBy({ code });
  }

  findUpcoming(now: string, filters: SearchFilters = {}) {
    const query = this.repo.createQueryBuilder('e').where('e.startsAt > :now', { now });

    if (filters.name) query.andWhere('LOWER(e.name) LIKE :name', { name: `%${filters.name.toLowerCase()}%` });
    if (filters.venue) query.andWhere('LOWER(e.venue) LIKE :venue', { venue: `%${filters.venue.toLowerCase()}%` });
    if (filters.category) query.andWhere('LOWER(e.category) = :category', { category: filters.category.toLowerCase() });
    if (filters.from) query.andWhere('e.startsAt >= :from', { from: filters.from });
    if (filters.to) query.andWhere('e.startsAt <= :to', { to: filters.to });
    if (filters.minPrice !== undefined) query.andWhere('e.price >= :minPrice', { minPrice: filters.minPrice });
    if (filters.maxPrice !== undefined) query.andWhere('e.price <= :maxPrice', { maxPrice: filters.maxPrice });

    return query.orderBy('e.startsAt', 'ASC').getMany();
  }

  save(event: NewEvent | EventRecord) {
    return this.repo.save(this.repo.create(event));
  }

  async delete(id: number) {
    await this.repo.delete(id);
  }
}
