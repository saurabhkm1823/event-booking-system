import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../app.setup';

describe('Auth API', () => {
  let app: INestApplication;
  const credentials = { email: 'asha@example.com', password: 'secret123' };
  const post = (path: string, body: object) => request(app.getHttpServer()).post(path).send(body);

  beforeEach(async () => {
    process.env.DB_PATH = ':memory:'; // tests only; the real app uses a file
    process.env.JWT_SECRET = 'test-secret';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(() => app.close());

  it('registers a user and then logs them in', async () => {
    const registered = await post('/api/auth/register', credentials).expect(201);
    expect(registered.body).toEqual({ id: 1, email: credentials.email, role: 'user' });

    const loggedIn = await post('/api/auth/login', credentials).expect(200);
    expect(loggedIn.body.accessToken).toEqual(expect.any(String));
  });

  it('rejects a duplicate email', async () => {
    await post('/api/auth/register', credentials).expect(201);
    await post('/api/auth/register', credentials).expect(409);
  });

  it('rejects invalid input', async () => {
    await post('/api/auth/register', { email: 'not-an-email', password: '1' }).expect(400);
  });

  it('does not let a client choose the admin role', async () => {
    await post('/api/auth/register', { ...credentials, role: 'admin' }).expect(400);
  });
});
