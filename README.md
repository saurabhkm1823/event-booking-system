# Boxoffice: Event Ticket Booking System

A full-stack event ticket booking app built for the Incubyte TDD Kata. Customers browse and search upcoming events, book tickets and cancel bookings. Admins add, update and delete events and add seats.

- **Backend:** NestJS (TypeScript), TypeORM, SQLite (file database), JWT authentication, Jest
- **Frontend:** React, Vite, Tailwind CSS (HTML5/CSS3)

## Screenshots

| Events and search | Booking tickets |
|---|---|
| ![Events](docs/screenshots/events.png) | ![Booking](docs/screenshots/booking.png) |

| My bookings | Admin: manage events |
|---|---|
| ![My bookings](docs/screenshots/my-bookings.png) | ![Admin](docs/screenshots/admin.png) |

## Features

- Register and log in with JWT token authentication
- Browse upcoming events, soonest first
- Search by name, venue, category, date range and price range
- Book any number of tickets (a whole number from 1 up to the seats left)
- "Book" is disabled when an event is sold out or has started
- My Bookings page with Cancel on bookings that can still be cancelled
- Admin screen to add, edit and delete events and to add seats

## Business rules (all covered by tests)

- **Unique event code:** creating or updating an event with an existing code is rejected (409).
- **Ticket count:** must be a whole number of at least 1 and no more than the seats available. Invalid requests are rejected (400) and the seats do not change.
- **No past events:** an event whose start time has passed cannot be booked.
- **Booking record:** stores the user, event, tickets, total price (price at booking time times tickets), booking time and status (`confirmed` or `cancelled`).
- **Cancellation:** only the user who made the booking, only before the event starts, and never twice. Cancelling returns the tickets to the seats available.
- **No overselling:** seat deduction is one conditional SQL `UPDATE ... WHERE seatsAvailable >= n`, which SQLite runs atomically. A test fires six simultaneous bookings at an event with three seats and checks that exactly three succeed.

## Running locally

You need Node.js 20 or newer.

### 1. Backend (port 3000)

```bash
cd backend
npm install

# Creates the admin account and a few demo events (safe to run again)
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=changeme123 npm run seed

# Starts the API. JWT_SECRET is required.
JWT_SECRET=local-dev-secret npm start
```

The database is the file `backend/database.sqlite`, created on first start. Set `DB_PATH` to use another location and `PORT` to change the port.

### 2. Frontend (port 5173)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The dev server forwards `/api` calls to the backend.

### Accounts

- **Admin:** `admin@example.com` / `changeme123` (created by the seed command; demo credentials only)
- **Customer:** use "Create an account" on the login page. Registration always creates a normal user; nobody can choose the admin role, so admins are created only with the seed command.

## API

All routes are under `/api`. Everything except register and login needs `Authorization: Bearer <token>`.

| Method and path | Who | Purpose |
|---|---|---|
| `POST /auth/register` | anyone | Create an account |
| `POST /auth/login` | anyone | Returns `{ accessToken }` |
| `GET /events` | user | Upcoming events |
| `GET /events/search` | user | Filters: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| `POST /events` | admin | Add an event |
| `PUT /events/:id` | admin | Update event details (seats change only through add-seats and bookings) |
| `DELETE /events/:id` | admin | Delete an event |
| `POST /events/:id/add-seats` | admin | `{ "seats": 50 }` |
| `POST /events/:id/book` | user | `{ "tickets": 2 }` |
| `GET /bookings/me` | user | My bookings, newest first |
| `POST /bookings/:id/cancel` | owner | Cancel a booking |

## Design

The backend is layered: controllers handle HTTP, services hold the business rules, and repositories hold the database code.

- Services depend on small repository **interfaces** (`UserRepository`, `EventRepository`, `BookingRepository`), not on TypeORM. This is the Dependency Inversion Principle, and it lets the service unit tests run against in-memory fakes.
- NestJS modules wire the real TypeORM repositories into the services.
- `JwtAuthGuard` checks the token and `RolesGuard` with `@Roles('admin')` protects admin routes.
- Event start times are stored as UTC ISO strings, so SQL date comparisons and sorting match time order.

## Testing

Tests were written first for the backend, and the git history shows the red, green pattern: a `test:` commit with failing tests, then a `feat:` commit that makes them pass.

```bash
cd backend
npm test            # run all tests
npm run test:cov    # run with coverage
```

- **Unit tests** exercise the services against in-memory repositories (auth, events, bookings).
- **End-to-end tests** call the real HTTP API with SuperTest against a real SQLite database, including access control, search filters, validation and the concurrent booking test.

### Test report

<!-- Paste the output of `npm run test:cov` between the backticks. -->

```

> event-booking-backend@0.1.0 test:cov
> jest --coverage

PASS src/events/events.service.spec.ts (6.147 s)
PASS src/bookings/bookings.service.spec.ts (6.29 s)
PASS src/auth/auth.service.spec.ts (6.526 s)
PASS src/auth/auth.login.spec.ts (6.904 s)
PASS src/auth/auth.e2e.spec.ts (7.68 s)
PASS src/bookings/bookings.e2e.spec.ts (14.467 s)
PASS src/events/events.e2e.spec.ts (16.015 s)
----------------------------------|---------|----------|---------|---------|-------------------
File                              | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
----------------------------------|---------|----------|---------|---------|-------------------
All files                         |   96.92 |    83.78 |   97.64 |   99.05 |                   
 src                              |     100 |       50 |     100 |     100 |                   
  app.module.ts                   |     100 |       50 |     100 |     100 | 12                
  app.setup.ts                    |     100 |      100 |     100 |     100 |                   
 src/auth                         |   98.96 |    91.66 |     100 |     100 |                   
  auth.controller.ts              |     100 |      100 |     100 |     100 |                   
  auth.module.ts                  |   93.33 |        0 |     100 |     100 | 15                
  auth.service.ts                 |     100 |      100 |     100 |     100 |                   
  credentials.dto.ts              |     100 |      100 |     100 |     100 |                   
  current-user.decorator.ts       |     100 |      100 |     100 |     100 |                   
  jwt-auth.guard.ts               |     100 |      100 |     100 |     100 |                   
  roles.guard.ts                  |     100 |      100 |     100 |     100 |                   
  typeorm-user.repository.ts      |     100 |      100 |     100 |     100 |                   
  user.entity.ts                  |     100 |      100 |     100 |     100 |                   
 src/bookings                     |   94.11 |    78.12 |     100 |   97.29 |                   
  booking.dto.ts                  |     100 |      100 |     100 |     100 |                   
  booking.entity.ts               |     100 |      100 |     100 |     100 |                   
  bookings.controller.ts          |     100 |      100 |     100 |     100 |                   
  bookings.module.ts              |     100 |      100 |     100 |     100 |                   
  bookings.service.ts             |   94.87 |    85.71 |     100 |   96.77 | 99                
  in-memory-booking.repository.ts |    92.3 |    77.77 |     100 |     100 | 13,31             
  typeorm-booking.repository.ts   |   85.71 |        0 |     100 |   91.66 | 32-33             
 src/events                       |   97.91 |    89.28 |   94.44 |     100 |                   
  event.dto.ts                    |     100 |      100 |     100 |     100 |                   
  event.entity.ts                 |     100 |      100 |     100 |     100 |                   
  events.controller.ts            |     100 |      100 |     100 |     100 |                   
  events.module.ts                |     100 |      100 |     100 |     100 |                   
  events.service.ts               |   96.29 |     92.3 |     100 |     100 | 44                
  in-memory-event.repository.ts   |   90.47 |    85.71 |   81.81 |     100 | 24                
  typeorm-event.repository.ts     |     100 |     87.5 |     100 |     100 | 20                
----------------------------------|---------|----------|---------|---------|-------------------

Test Suites: 7 passed, 7 total
Tests:       68 passed, 68 total
Snapshots:   0 total
Time:        17.115 s, estimated 18 s
Ran all test suites.
```

The frontend was built after the backend and has **no automated tests yet**. It was checked by hand against the running API (screenshots above).

## Known limitations

- Taking seats and saving the booking are two statements, not one database transaction. If saving fails, the seats are put back. With PostgreSQL I would use a real transaction.
- The database schema is created automatically (`synchronize: true`). A production system would use migrations.
- Search and the event list show upcoming events only, so the admin screen cannot edit past events.
- Frontend has no automated tests, and the app is not deployed.

## My AI Usage

**Tools:** I used **Claude** (Anthropic's chat assistant in claude.ai) for this project. I did not use any other AI tool.

**How I used it:**
- Choosing the stack. I know Spring Boot, and Claude pointed out that Spring is not allowed in this assessment and suggested NestJS because its concepts map closely (controllers, injectable services, guards, validation pipes).
- Planning the endpoints, business rules and the order of work.
- Writing the test files first and then the implementations, step by step (auth, events, bookings). I ran every test run myself and made each commit.
- Generating the React and Tailwind frontend, which I ran in the browser and checked against the API.
- Debugging local setup problems (wrong folders, terminal paste errors, a project folder I had moved to the Bin by mistake).

**What I did myself:** ran and verified every step, made all commits, and tested the final app in the browser (booking, cancelling, seat counts, admin screen).

**Co-authorship:** every commit made with Claude's help has a `Co-authored-by` trailer.

**Chat history:** the full, unedited conversation is in the `prompts/` folder.

**Reflection:**
<!-- Write this in your own words before submitting: what AI sped up, what you had to check or fix yourself, what you learned about NestJS/TDD, and what you would do differently. -->

TODO: I had two days to complete the assessment, so I used Claude to speed up the work. I gave it the assessment PDF and asked it to read it, and we then planned the work together: the stack, the endpoints, the business rules and the order of the steps.

My previous backend experience is with Spring Boot, which this assessment does not allow. Claude suggested NestJS with TypeScript, because its controllers, services, guards and validation work in a similar way. Those similarities helped me follow the code Claude wrote while I learned the framework.

Claude generated the application code, the React frontend and most of the initial tests. I ran every step myself: I checked that each new test suite failed first and then passed, made every commit, and fixed my own setup problems along the way. I also tested the finished application in the browser. One check I found especially useful was to note an event's available seats, book several tickets, then cancel the booking and verify that the original seat count returned. This gave me a concrete way to confirm that the behaviour matched the rules in the assessment.


