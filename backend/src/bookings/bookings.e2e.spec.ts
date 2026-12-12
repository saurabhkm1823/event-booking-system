import { INestApplication } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { Repository } from 'typeorm';
import { AppModule } from '../app.module';
import { configureApp } from '../app.setup';
import { UserEntity } from '../auth/user.entity';

const DAY = 24 * 60 * 60 * 1000;
const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();

const eventDetails = (overrides: object = {}) => ({
  code: 'ROCK-1',
  name: 'Rock Night',
  venue: 'Arena',
  category: 'concert',
  startsAt: inDays(10),
  price: 50,
  ...overrides,
});

describe('Bookings API', () => {
  let app: INestApplication;
  let users: Repository<UserEntity>;
  let admin: string;
  let asha: string;
  let ravi: string;

  const http = () => request(app.getHttpServer());
  const as = (token: string, req: request.Test) => req.set('Authorization', `Bearer ${token}`);

  async function tokenFor(email: string, role: 'user' | 'admin' = 'user') {
    const credentials = { email, password: 'secret123' };
    await http().post('/api/auth/register').send(credentials);
    if (role === 'admin') await users.update({ email }, { role: 'admin' });
    return (await http().post('/api/auth/login').send(credentials)).body.accessToken as string;
  }

  const createEvent = (overrides: object = {}, seatsAvailable = 10) =>
    as(admin, http().post('/api/events')).send({ ...eventDetails(overrides), seatsAvailable });
  const book = (token: string, eventId: number, tickets: number) =>
    as(token, http().post(`/api/events/${eventId}/book`)).send({ tickets });
  const cancel = (token: string, bookingId: number) => as(token, http().post(`/api/bookings/${bookingId}/cancel`));
  const seatsLeft = async (code = 'ROCK-1') => {
    const list = await as(asha, http().get('/api/events')).expect(200);
    return list.body.find((e: { code: string }) => e.code === code).seatsAvailable;
  };

  beforeEach(async () => {
    process.env.DB_PATH = ':memory:';
    process.env.JWT_SECRET = 'test-secret';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    users = app.get(getRepositoryToken(UserEntity));
    admin = await tokenFor('admin@example.com', 'admin');
    asha = await tokenFor('asha@example.com');
    ravi = await tokenFor('ravi@example.com');
  });

  afterEach(() => app.close());

  it('requires a login', async () => {
    await http().post('/api/events/1/book').send({ tickets: 1 }).expect(401);
    await http().get('/api/bookings/me').expect(401);
    await http().post('/api/bookings/1/cancel').expect(401);
  });

  describe('booking', () => {
    it('books tickets, stores the record and reduces the seats', async () => {
      await createEvent().expect(201);

      const res = await book(asha, 1, 3).expect(201);

      expect(res.body).toMatchObject({ id: 1, eventId: 1, tickets: 3, totalPrice: 150, status: 'confirmed' });
      expect(await seatsLeft()).toBe(7);
    });

    it('rejects invalid ticket counts and leaves the seats alone', async () => {
      await createEvent().expect(201);

      await book(asha, 1, 0).expect(400);
      await book(asha, 1, 1.5).expect(400);
      await book(asha, 1, 11).expect(400);
      await as(asha, http().post('/api/events/1/book')).send({}).expect(400);
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects a past event and an unknown event', async () => {
      await createEvent({ startsAt: inDays(-1) }).expect(201);

      await book(asha, 1, 1).expect(400);
      await book(asha, 99, 1).expect(404);
    });

    it('never sells more seats than exist when many people book at once', async () => {
      await createEvent({}, 3).expect(201);

      const results = await Promise.all(Array.from({ length: 6 }, () => book(asha, 1, 1)));
      const statuses = results.map((r) => r.status);

      expect(statuses.filter((s) => s === 201)).toHaveLength(3);
      expect(statuses.filter((s) => s !== 201).every((s) => s === 400 || s === 409)).toBe(true);
      expect(await seatsLeft()).toBe(0);
    });
  });

  describe('my bookings', () => {
    it("lists only the logged-in user's bookings with event details", async () => {
      await createEvent().expect(201);
      await book(asha, 1, 2).expect(201);
      await book(ravi, 1, 1).expect(201);

      const res = await as(asha, http().get('/api/bookings/me')).expect(200);

      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toMatchObject({ tickets: 2, canCancel: true, event: { name: 'Rock Night' } });
    });
  });

  describe('cancelling', () => {
    beforeEach(async () => {
      await createEvent().expect(201);
      await book(asha, 1, 4).expect(201);
    });

    it('cancels a booking and returns the seats', async () => {
      const res = await cancel(asha, 1).expect(200);

      expect(res.body.status).toBe('cancelled');
      expect(await seatsLeft()).toBe(10);
    });

    it("rejects cancelling someone else's booking", async () => {
      await cancel(ravi, 1).expect(403);
      expect(await seatsLeft()).toBe(6);
    });

    it('rejects cancelling twice and unknown bookings', async () => {
      await cancel(asha, 1).expect(200);
      await cancel(asha, 1).expect(409);
      await cancel(asha, 99).expect(404);
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects cancelling after the event has started', async () => {
      const { seatsAvailable: _seats, ...details } = { ...eventDetails({ startsAt: inDays(-1) }), seatsAvailable: 0 };
      await as(admin, http().put('/api/events/1')).send(details).expect(200);

      await cancel(asha, 1).expect(400);
    });
  });
});
