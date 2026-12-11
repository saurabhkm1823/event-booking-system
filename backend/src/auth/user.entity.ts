import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { User } from './auth.service';

@Entity('users')
export class UserEntity implements User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'text', unique: true })
  email!: string;

  @Column({ type: 'text' })
  passwordHash!: string;

  @Column({ type: 'text' })
  role!: User['role'];
}
