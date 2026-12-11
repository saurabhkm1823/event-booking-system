import { ConflictException } from '@nestjs/common';
import { AuthService, User, UserRepository } from './auth.service';

describe('AuthService.register', () => {
  let users: jest.Mocked<UserRepository>;
  let service: AuthService;

  beforeEach(() => {
    users = {
      findByEmail: jest.fn().mockResolvedValue(null),
      create: jest.fn(async (user) => ({ id: 1, ...user })),
    };
    service = new AuthService(users, { signAsync: jest.fn() });
  });

  it('creates a normal user and never returns the password hash', async () => {
    const result = await service.register('asha@example.com', 'secret123');

    expect(result).toEqual({ id: 1, email: 'asha@example.com', role: 'user' });
  });

  it('stores a hash instead of the plain password', async () => {
    await service.register('asha@example.com', 'secret123');

    const saved = users.create.mock.calls[0][0];
    expect(saved.passwordHash).toBeDefined();
    expect(saved.passwordHash).not.toBe('secret123');
  });

  it('rejects an email that is already registered', async () => {
    users.findByEmail.mockResolvedValue({ id: 1 } as User);

    await expect(service.register('asha@example.com', 'secret123')).rejects.toThrow(ConflictException);
    expect(users.create).not.toHaveBeenCalled();
  });
});
