import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { hash } from 'bcryptjs';
import { Repository } from 'typeorm';
import { AppModule } from './app.module';
import { UserEntity } from './auth/user.entity';
import { EventsService } from './events/events.service';

const DAY = 24 * 60 * 60 * 1000;

/**
 * Creates (or promotes) the admin account and, on an empty database, a few demo events.
 * Usage: ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=changeme123 npm run seed
 */
async function seed() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD');
  process.env.JWT_SECRET ??= 'seed-script-only'; // the seed never issues tokens

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  const users = app.get<Repository<UserEntity>>(getRepositoryToken(UserEntity));
  const passwordHash = await hash(password, 10);
  const existing = await users.findOneBy({ email });
  await users.save(existing ? { ...existing, role: 'admin', passwordHash } : users.create({ email, passwordHash, role: 'admin' }));
  console.log(`Admin ready: ${email}`);

  const events = app.get(EventsService);
  if ((await events.findUpcoming()).length === 0) {
    const inDays = (n: number, hour: number) => new Date(Math.floor(Date.now() / DAY) * DAY + n * DAY + hour * 3600_000).toISOString();
    const demo = [
      { code: 'CON-001', name: 'Indie Rock Night', venue: 'Phoenix Arena', category: 'concert', startsAt: inDays(7, 14), price: 45, seatsAvailable: 120 },
      { code: 'CON-002', name: 'Classical Evenings', venue: 'City Concert Hall', category: 'concert', startsAt: inDays(14, 13), price: 60, seatsAvailable: 80 },
      { code: 'CNF-001', name: 'DevSummit 2027', venue: 'Expo Centre', category: 'conference', startsAt: inDays(21, 4), price: 199, seatsAvailable: 300 },
      { code: 'SPT-001', name: 'City Derby', venue: 'National Stadium', category: 'sports', startsAt: inDays(10, 12), price: 25, seatsAvailable: 500 },
      { code: 'THR-001', name: 'The Last Monsoon', venue: 'Rangmanch Theatre', category: 'theatre', startsAt: inDays(5, 14), price: 30, seatsAvailable: 5 },
      { code: 'THR-002', name: 'Midsummer Night Comedy', venue: 'Rangmanch Theatre', category: 'theatre', startsAt: inDays(30, 13), price: 35, seatsAvailable: 60 },
    ];
    for (const event of demo) await events.create(event);
    console.log(`Added ${demo.length} demo events`);
  }
  await app.close();
}

seed().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
