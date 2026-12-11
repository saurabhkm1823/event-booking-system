import { UnauthorizedException } from '@nestjs/common';
import { hash } from 'bcryptjs';
import { AuthService, TokenSigner, UserRepository } from './auth.service';

describe('AuthService.login', () => {
  let users: jest.Mocked<UserRepository>;
  let tokens: jest.Mocked<TokenSigner>;
  let service: AuthService;

  beforeEach(async () => {
    const passwordHash = await hash('secret123', 10);
    users = {
      findByEmail: jest.fn().mockResolvedValue({ id: 1, email: 'asha@example.com', passwordHash, role: 'user' }),
      create: jest.fn(),
    };
    tokens = { signAsync: jest.fn().mockResolvedValue('signed-token') };
    service = new AuthService(users, tokens);
  });

  it('returns a token carrying the user id and role', async () => {
    await expect(service.login('asha@example.com', 'secret123')).resolves.toEqual({ accessToken: 'signed-token' });
    expect(tokens.signAsync).toHaveBeenCalledWith({ sub: 1, role: 'user' });
  });

  it('rejects a wrong password', async () => {
    await expect(service.login('asha@example.com', 'wrong')).rejects.toThrow(UnauthorizedException);
  });

  it('rejects an unknown email', async () => {
    users.findByEmail.mockResolvedValue(null);

    await expect(service.login('nobody@example.com', 'secret123')).rejects.toThrow(UnauthorizedException);
  });
});
