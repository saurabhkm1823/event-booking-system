import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';

export interface User {
  id: number;
  email: string;
  passwordHash: string;
  role: 'user' | 'admin';
}

/** Storage contract, so the service does not depend on a specific database. */
export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  create(user: Omit<User, 'id'>): Promise<User>;
}

export interface TokenSigner {
  signAsync(payload: { sub: number; role: User['role'] }): Promise<string>;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenSigner,
  ) {}

  async register(email: string, password: string): Promise<Omit<User, 'passwordHash'>> {
    if (await this.users.findByEmail(email)) {
      throw new ConflictException('Email is already registered');
    }
    const passwordHash = await hash(password, 10);
    const { id, role } = await this.users.create({ email, passwordHash, role: 'user' });
    return { id, email, role };
  }

  async login(email: string, password: string): Promise<{ accessToken: string }> {
    const user = await this.users.findByEmail(email);
    // Same error for both cases, so callers cannot discover which emails exist.
    if (!user || !(await compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return { accessToken: await this.tokens.signAsync({ sub: user.id, role: user.role }) };
  }
}
