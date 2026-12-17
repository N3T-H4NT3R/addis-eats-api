# Addis Eats API

NestJS learning API for authentication, restaurants, dishes, orders, support triage, uploads, and notification jobs. This repository uses in-memory application repositories; Redis is used by the notification queue.

## Prerequisites

- Node.js 20 or newer and npm
- Docker Compose (or a local Redis 7+ server)

## Fresh clone setup

From a fresh clone, run:

```sh
npm ci
cp .env.example .env
cp postman/local.example.json postman/local.json
docker compose up -d redis
npm run start:dev
```

## Configuration

The configuration is loaded and validated centrally at startup. Development mode generates temporary JWT keys if the example keys are not set; set independent secrets of at least 32 characters for production. The checked-in `.env.example` contains every supported setting and safe local defaults. Never commit `.env`, passwords, tokens, API keys, or production secrets.

## Run the API

The API listens at `http://localhost:3000/api/v1`. Swagger UI is at `http://localhost:3000/docs`. Keep Redis running while using queue-backed features and Newman. If Redis is already installed locally, start it yourself and skip the Compose command. To stop the Compose Redis service, run `docker compose down`.

## Seed data and demo accounts

Repositories are seeded from `src/users/users.seed.ts`, `src/restaurants/restaurant-seed.ts`, `src/dishes/dishes.seed.ts`, and `src/orders/orders.seed.ts` at each process start. They are intentionally in-memory, so restarting reconstructs the same fixture set rather than appending duplicate rows. User seed setup hashes the shared exercise password `Password123!` at bootstrap.

| Email | Roles | Password |
| --- | --- | --- |
| `customer@addiseats.test` | customer | `Password123!` |
| `customer2@addiseats.test` | customer | `Password123!` |
| `staff@addiseats.test` | customer, staff | `Password123!` |
| `admin@addiseats.test` | admin | `Password123!` |
| `courier@addiseats.test` | courier | `Password123!` |

These accounts and credentials are fixtures for local learning only. Do not deploy them.

## Run tests and audit

```sh
npm run build
npm run lint
npm test -- --runInBand
npm run test:e2e -- --runInBand
npm run audit
```

## Newman API acceptance

For the API-level acceptance run, start Redis and the API as above, then run:

```sh
npm run newman
```

Newman runs `postman/addis-eats.openapi.collection.json` against `postman/local.json` and writes `postman/newman-report.html`. The collection tests setup/login, catalog, order authorization, security refusals, queue behavior, and error responses.

Verification performed for this revision: `npm ci` completed, the build and unit/e2e suites passed, and the collection ran against `postman/local.example.json` with 30 requests, 60 assertions, and zero failures. This verifies the clean-install path and committed environment template; it was not run from a separate Git clone.

## Repository map and useful commands

The module inventory is in [docs/repository-inventory.md](docs/repository-inventory.md). The editable module graph source is [docs/module-graph.mmd](docs/module-graph.mmd). Audit evidence and known limitations are recorded in [AUDIT.md](AUDIT.md) and [GAPS.md](GAPS.md).

| Command | Purpose |
| --- | --- |
| `npm run start:dev` | Start with watch mode |
| `npm run build` | Compile production output |
| `npm test -- --runInBand` | Run unit tests |
| `npm run test:e2e -- --runInBand` | Run e2e tests |
| `npm run newman` | Run the HTTP collection |
| `npm run audit` | Print the twelve audit counts |
| `docker compose down` | Stop local Redis |

## Exercise evidence

- [demo.md](demo.md) contains the eight-step rehearsal.
- [starter/readme-observer.md](starter/readme-observer.md) contains the silent-observer protocol.
- [starter/swagger-checklist.md](starter/swagger-checklist.md) contains the `/docs` review checklist.
- [starter/final-check.sh](starter/final-check.sh) runs the final repository checks.
