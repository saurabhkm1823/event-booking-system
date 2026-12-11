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

const sample = (overrides: object = {}) => ({
  code: 'ROCK-1',
  name: 'Rock Night',
  venue: 'Arena',
  category: 'concert',
  startsAt: inDays(10),
  price: 50,
  seatsAvailable: 100,
  ...overrides,
});

describe('Events API', () => {
  let app: INestApplication;
  let users: Repository<UserEntity>;
  let admin: string;
  let user: string;

  const http = () => request(app.getHttpServer());
  const asAdmin = (req: request.Test) => req.set('Authorization', `Bearer ${admin}`);
  const asUser = (req: request.Test) => req.set('Authorization', `Bearer ${user}`);

  /** Registers an account, optionally promotes it to admin, then logs in for a token. */
  async function tokenFor(email: string, role: 'user' | 'admin') {
    const credentials = { email, password: 'secret123' };
    await http().post('/api/auth/register').send(credentials);
    if (role === 'admin') await users.update({ email }, { role: 'admin' });
    const res = await http().post('/api/auth/login').send(credentials);
    return res.body.accessToken as string;
  }

  const createEvent = (overrides: object = {}) => asAdmin(http().post('/api/events')).send(sample(overrides));

  beforeEach(async () => {
    process.env.DB_PATH = ':memory:';
    process.env.JWT_SECRET = 'test-secret';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    users = app.get(getRepositoryToken(UserEntity));
    admin = await tokenFor('admin@example.com', 'admin');
    user = await tokenFor('asha@example.com', 'user');
  });

  afterEach(() => app.close());

  describe('access control', () => {
    it('rejects requests without a token', async () => {
      await http().get('/api/events').expect(401);
    });

    it('rejects an invalid token', async () => {
      await http().get('/api/events').set('Authorization', 'Bearer nonsense').expect(401);
    });

    it('stops normal users from managing events', async () => {
      await asUser(http().post('/api/events')).send(sample()).expect(403);
      await asUser(http().put('/api/events/1')).send(sample()).expect(403);
      await asUser(http().delete('/api/events/1')).expect(403);
      await asUser(http().post('/api/events/1/add-seats')).send({ seats: 5 }).expect(403);
    });
  });

  describe('create and list', () => {
    it('lets an admin create an event that users can then see', async () => {
      const created = await createEvent().expect(201);
      expect(created.body).toMatchObject({ id: 1, code: 'ROCK-1', seatsAvailable: 100 });

      const list = await asUser(http().get('/api/events')).expect(200);
      expect(list.body).toHaveLength(1);
    });

    it('only lists upcoming events, soonest first', async () => {
      await createEvent({ code: 'LATE', startsAt: inDays(20) }).expect(201);
      await createEvent({ code: 'PAST', startsAt: inDays(-5) }).expect(201);
      await createEvent({ code: 'SOON', startsAt: inDays(2) }).expect(201);

      const list = await asUser(http().get('/api/events')).expect(200);

      expect(list.body.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATE']);
    });

    it('rejects a duplicate event code', async () => {
      await createEvent().expect(201);
      await createEvent({ name: 'Another' }).expect(409);
    });

    it('rejects invalid details', async () => {
      await createEvent({ price: -1 }).expect(400);
      await createEvent({ code: 'X', startsAt: 'tomorrow-ish' }).expect(400);
      await createEvent({ code: 'Y', seatsAvailable: 2.5 }).expect(400);
    });
  });

  describe('search', () => {
    beforeEach(async () => {
      await createEvent({ code: 'A', name: 'Rock Night', venue: 'Arena', category: 'concert', price: 50, startsAt: inDays(10) });
      await createEvent({ code: 'B', name: 'Tech Summit', venue: 'Expo Hall', category: 'conference', price: 200, startsAt: inDays(20) });
      await createEvent({ code: 'C', name: 'City Derby', venue: 'Stadium', category: 'sports', price: 20, startsAt: inDays(30) });
    });

    const codes = async (query: object) => {
      const res = await asUser(http().get('/api/events/search')).query(query).expect(200);
      return res.body.map((e: { code: string }) => e.code);
    };

    it('finds events by name, ignoring case', async () => {
      expect(await codes({ name: 'rock' })).toEqual(['A']);
    });

    it('finds events by venue', async () => {
      expect(await codes({ venue: 'expo' })).toEqual(['B']);
    });

    it('finds events by category', async () => {
      expect(await codes({ category: 'sports' })).toEqual(['C']);
    });

    it('finds events within a price range', async () => {
      expect(await codes({ minPrice: 40, maxPrice: 100 })).toEqual(['A']);
    });

    it('finds events within a date range', async () => {
      expect(await codes({ from: inDays(15), to: inDays(25) })).toEqual(['B']);
    });

    it('combines filters and returns everything when none are given', async () => {
      expect(await codes({ category: 'concert', maxPrice: 10 })).toEqual([]);
      expect(await codes({})).toEqual(['A', 'B', 'C']);
    });

    it('rejects a bad filter value', async () => {
      await asUser(http().get('/api/events/search')).query({ minPrice: 'cheap' }).expect(400);
    });
  });

  describe('update, delete and add seats', () => {
    const { seatsAvailable: _seats, ...details } = sample();

    it('updates an event', async () => {
      await createEvent().expect(201);

      const res = await asAdmin(http().put('/api/events/1')).send({ ...details, name: 'Rock Night 2' }).expect(200);

      expect(res.body).toMatchObject({ id: 1, name: 'Rock Night 2', seatsAvailable: 100 });
    });

    it("rejects an update using another event's code and unknown ids", async () => {
      await createEvent().expect(201);
      await createEvent({ code: 'JAZZ-1' }).expect(201);

      await asAdmin(http().put('/api/events/2')).send(details).expect(409);
      await asAdmin(http().put('/api/events/99')).send(details).expect(404);
    });

    it('deletes an event', async () => {
      await createEvent().expect(201);

      await asAdmin(http().delete('/api/events/1')).expect(204);

      const list = await asUser(http().get('/api/events')).expect(200);
      expect(list.body).toEqual([]);
      await asAdmin(http().delete('/api/events/1')).expect(404);
    });

    it('adds seats and rejects invalid amounts', async () => {
      await createEvent().expect(201);

      const res = await asAdmin(http().post('/api/events/1/add-seats')).send({ seats: 50 }).expect(200);
      expect(res.body.seatsAvailable).toBe(150);

      await asAdmin(http().post('/api/events/1/add-seats')).send({ seats: 0 }).expect(400);
      await asAdmin(http().post('/api/events/1/add-seats')).send({ seats: 1.5 }).expect(400);
      await asAdmin(http().post('/api/events/99/add-seats')).send({ seats: 5 }).expect(404);
    });
  });
});
