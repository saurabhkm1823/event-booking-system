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

export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async register(_email: string, _password: string): Promise<Omit<User, 'passwordHash'>> {
    throw new Error('Not implemented');
  }
}
