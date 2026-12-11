import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { User, UserRepository } from './auth.service';
import { UserEntity } from './user.entity';

/** Database-backed implementation of the UserRepository contract. */
@Injectable()
export class TypeOrmUserRepository implements UserRepository {
  constructor(@InjectRepository(UserEntity) private readonly repo: Repository<UserEntity>) {}

  findByEmail(email: string): Promise<User | null> {
    return this.repo.findOneBy({ email });
  }

  create(user: Omit<User, 'id'>): Promise<User> {
    return this.repo.save(this.repo.create(user));
  }
}
