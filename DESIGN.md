# Addis Eats API — Design

## 1. Purpose and scope

Addis Eats is a NestJS API for restaurant discovery, menu browsing, authenticated ordering, order lifecycle updates, image upload, and asynchronous support triage. Its design prioritizes a small, explicit domain: server-owned pricing and order state, role-aware access, deterministic validation/errors, and a single in-memory repository boundary per aggregate. The HTTP surface is versioned under `/api/v1`; operational concerns such as request IDs, logging, throttling, timeout enforcement, and shaped errors are applied globally.

**Deliberately out of scope:** a durable database, distributed transactions, payment capture, live inventory, delivery assignment, multi-tenant isolation beyond the role rules shown here, a production AI provider, and a user-facing frontend. The repositories are in-memory and reset on process restart; Redis/BullMQ is used only for queued support triage and notification jobs. This document describes the current application, not a future production architecture.

## 2. Domain model, invariants, and status machine

### ER diagram

```mermaid
erDiagram
  USER ||--o{ ORDER : "customer"
  USER ||--o{ ORDER : "courier"
  RESTAURANT ||--o{ DISH : "menu"
  RESTAURANT ||--o{ ORDER : "receives"
  SUPPORT_MESSAGE {
    uuid id PK
    string message
    enum status
    json result
    datetime createdAt
  }
  ORDER {
    int id PK
    string customer
    enum area
    enum status
    int restaurantId FK
    int totalSantim
    int customerId FK
    int courierId FK
  }
  DISH {
    int id PK
    int restaurantId FK
    string name
    int priceSantim
  }
  RESTAURANT {
    int id PK
    string name
    bool isOpen
  }
  USER {
    int id PK
    string email UK
    enum roles
    int restaurantId FK
  }
```

`OrderLine` is a request DTO, not persisted: create requests carry `dishId`/`quantity`, but the order repository stores only the computed `totalSantim`.

### Invariants and enforcement points

| Invariant | Enforcement point |
|---|---|
| A restaurant must exist before a dish is created. | `src/dishes/dishes.service.ts` (`create`) |
| A restaurant must exist and be open before an order is created. | `src/orders/orders.service.ts` (`create`) |
| Every order line references an existing dish. | `src/orders/orders.service.ts` (`create`) |
| Every dish in an order belongs to the selected restaurant. | `src/orders/orders.service.ts` (`create`) |
| Order total is computed from server dish prices × quantities, never from a client total. | `src/orders/orders.service.ts` (`priceOrder`) |
| An order starts in `PENDING`. | `src/orders/orders.service.ts` (`create`) |
| Status changes must follow the machine below. | `src/orders/orders.service.ts` (`ALLOWED`, `updateStatusForOrder`) |
| An order is readable only by its customer, assigned courier, restaurant staff, or an admin. | `src/orders/order-policy.ts` (`read`); `src/orders/orders.service.ts` (`visibleToUser`) |
| A customer may cancel only their own `PENDING` order. | `src/orders/order-policy.ts` (`cancel`) |
| A courier may update only an assigned order. | `src/orders/order-policy.ts` (`updateStatus`) |
| Staff may operate across the order lifecycle, but are scoped to their restaurant by list visibility. | `src/orders/order-policy.ts`; `src/orders/orders.service.ts` (`visibleToUser`) |
| `GET /orders` scopes by user before filtering, sorting, and pagination. | `src/orders/orders.service.ts` (`findAll`, `visibleToUser`, `applyFilters`, `toPage`) |
| `DELETE /orders/:id` is idempotent: deleting a missing order still answers 204. | `src/orders/orders.service.ts` (`remove`) |
| A support message starts `PENDING`; completion writes `CLASSIFIED` or `FALLBACK` with a result. | `src/support/support-messages.service.ts` (`accept`, `processTriage`); `src/support/support-messages.repository.ts` (`complete`) |
| A support message is found by its unguessable UUID. | `src/support/support-messages.repository.ts`; `src/support/support-messages.controller.ts` |
| **FLAGGED:** no persistent uniqueness constraint exists for user email because repositories are in-memory. | `src/users/users.repository.ts` |

### Status machine

Exactly six transitions are designed. Same-status requests are idempotent no-ops, not transitions.

| From | To | Trigger / actor | Enforcement |
|---|---|---|---|
| `PENDING` | `PREPARING` | staff/admin/courier status update | `src/orders/orders.service.ts` (`ALLOWED`) |
| `PENDING` | `CANCELLED` | customer cancel or status update | `src/orders/orders.service.ts` (`ALLOWED`) |
| `PREPARING` | `READY` | staff/admin/courier status update | `src/orders/orders.service.ts` (`ALLOWED`) |
| `PREPARING` | `CANCELLED` | customer cancel or status update | `src/orders/orders.service.ts` (`ALLOWED`) |
| `READY` | `DELIVERED` | courier/admin status update | `src/orders/orders.service.ts` (`ALLOWED`) |
| `READY` | `CANCELLED` | customer/admin cancellation | `src/orders/orders.service.ts` (`ALLOWED`) |

## 3. HTTP routes checked against `api-standard.md`

All routes use the global prefix `/api` and URI version `1`, so the effective base is `/api/v1`. `api-standard.md` requires exactly five error fields (`statusCode`, `message`, `path`, `timestamp`, `requestId`); `src/common/filters/all-exceptions.filter.ts` and `src/main.ts` provide that shape.

| Method | Path | Auth / roles | Success | `api-standard.md` |
|---|---|---|---|---|
| GET | `/api/v1` | Public | 200 string | PASS |
| GET | `/api/v1/health` | Public; throttle skipped | 200 `{status:"ok"}` | PASS |
| POST | `/api/v1/auth/register` | Public; throttle 100/10s | 201 safe user | PASS |
| POST | `/api/v1/auth/login` | Public; throttle 100/10s | 201 tokens | PASS |
| POST | `/api/v1/auth/refresh` | Public; throttle 50/60s | 201 rotated tokens | PASS |
| GET | `/api/v1/auth/me` | JWT | 200 safe user | PASS |
| GET | `/api/v1/restaurants` | Public; throttle 500/60s | 200 page | PASS |
| GET | `/api/v1/restaurants/:id` | Public; throttle 500/60s | 200 restaurant | PASS |
| POST | `/api/v1/restaurants/:id/image` | JWT; staff owns restaurant or admin | 201 restaurant | PASS |
| GET | `/api/v1/dishes` | JWT; any authenticated role | 200 dish[] | PASS |
| GET | `/api/v1/dishes/:id` | JWT; any authenticated role | 200 dish | PASS |
| POST | `/api/v1/dishes` | JWT; any authenticated role | 201 dish | PASS |
| POST | `/api/v1/dishes/:id/image` | JWT; staff owns restaurant or admin | 201 dish | PASS |
| GET | `/api/v1/restaurants/:id/dishes` | Public | 200 dish[] | PASS |
| GET | `/api/v1/restaurants/:id/dishes/:dishId` | Public | 200 dish | PASS |
| GET | `/api/v1/restaurants/:id/orders` | Public (`@ApiBearerAuth` only) | 200 page | PASS |
| GET | `/api/v1/orders` | JWT; customer/staff/admin/courier | 200 page | PASS |
| GET | `/api/v1/orders/:id` | JWT; order read policy | 200 order | PASS |
| POST | `/api/v1/orders` | JWT; customer/staff/admin | 201 order + Location | PASS |
| PATCH | `/api/v1/orders/:id/status` | JWT; order update policy | 200 order | PASS |
| PATCH | `/api/v1/orders/:id/cancel` | JWT; order cancel policy | 200 order | PASS |
| DELETE | `/api/v1/orders/:id` | JWT; admin | 204 | PASS |
| POST | `/api/v1/support-messages` | Public | 201 triage response | PASS |
| GET | `/api/v1/support-messages/:id` | Public | 200 triage response | PASS |
| GET | `/api/v1/_dev/block` | Public; development only | 200 duration | PASS |
| GET | `/api/v1/_dev/block-worker` | Public; development only | 200 duration | PASS |
| GET | `/api/v1/_dev/boom` | Public; development only | 500 dev / 404 prod | PASS |

## 4. Layers and module graph

### Four-layer view

```mermaid
flowchart LR
  HTTP["HTTP / WebSocket<br/>controllers, guards, pipes"] --> APP["Application<br/>services and policy"]
  APP --> DOMAIN["Domain / repositories<br/>types, transitions, in-memory state"]
  DOMAIN --> EXTERNAL["External<br/>storage, Redis/BullMQ, AI/mail"]
```

The HTTP layer owns transport concerns; application services own orchestration and invariants; repositories own aggregate state; external adapters perform storage, queue, mail, and AI work.

### Module graph from Day 70

```mermaid
flowchart TD
  App[AppModule] --> Auth[AuthModule]
  App --> Restaurants[RestaurantsModule]
  App --> Dishes[DishesModule]
  App --> Payments[PaymentsModule]
  App --> Orders[OrdersModule]
  App --> Support[SupportMessagesModule]
  App --> Jobs[NotificationsJobsModule]
  Orders --> Restaurants
  Orders --> Dishes
  Orders --> Notifications[NotificationsModule]
  Orders --> Events[EventEmitter]
  Support --> Jobs
  Jobs --> Redis[(Redis / BullMQ)]
  Auth --> Users[UsersModule]
  Orders -.-> Auth
```

## 5. Cross-cutting concerns

1. **Prefix/version:** `src/main.ts` sets `api` and URI version `1`; every route table path includes `/api/v1`.
2. **Validation:** the global `ValidationPipe` whitelists, forbids unknown fields, transforms, and flattens errors; request DTOs carry field rules.
3. **Authentication/authorization:** `JwtAuthGuard` is global, `@Public()` bypasses it, `RolesGuard` checks route roles, and order/image policy guards add resource-aware checks.
4. **Error contract:** `AllExceptionsFilter` translates Nest, domain, and unexpected errors to the five-field shape from `api-standard.md`.
5. **Request correlation:** `RequestIdMiddleware` supplies/propagates `x-request-id`; the filter and logger carry it through.
6. **Observability:** Pino logging and `LoggingInterceptor` record requests; `EventLoopLagService` exposes operational lag; unexpected errors are logged with context.
7. **Resilience/limits:** `ThrottleGuard` applies route/global limits, `TimeoutInterceptor` bounds handler time, JSON/urlencoded bodies are capped at 100 KB, and image uploads are capped at 2 MB.
8. **Async boundaries:** support triage and notifications use `NotificationsQueueProducer`/BullMQ where configured, while unit/test mode uses in-process scheduling.

## 6. Decision records

### ADR-01 — In-memory repositories

**Status:** Accepted  
**Decision:** Keep aggregate state in in-memory repositories for this exercise.  
**Reason:** The API can demonstrate domain and HTTP behavior without database setup.  
**Consequence:** State disappears on restart and there is no persistence or cross-process concurrency.

### ADR-02 — Server-owned order pricing

**Status:** Accepted  
**Decision:** Compute `totalSantim` from dish prices and quantities in `OrdersService`.  
**Reason:** Clients must not be able to alter the price of an order.  
**Consequence:** A create request never accepts a total, and dish price changes affect only future orders.

### ADR-03 — Explicit status transition table

**Status:** Accepted  
**Decision:** Represent allowed transitions in a `Record<OrderStatus, readonly OrderStatus[]>`.  
**Reason:** The compiler must be updated when a status is added, and invalid transitions fail deterministically.  
**Consequence:** The table is the policy source; the current implementation is one transition behind the design and is listed in Section 7.

### ADR-04 — Scope before pagination

**Status:** Accepted  
**Decision:** Apply user visibility and query filters before sort and pagination.  
**Reason:** Pagination must describe the caller's visible dataset, not a global dataset.  
**Consequence:** `GET /orders` performs in-memory filtering and sorting; large datasets would require indexed storage.

### ADR-05 — One shaped error response

**Status:** Accepted  
**Decision:** Route every exception through `AllExceptionsFilter` and `createApiError`.  
**Reason:** Validation, domain, Nest, and unexpected failures should have the same observable contract.  
**Consequence:** Internal stack traces stay out of responses; unexpected failures become generic `Internal server error`.

## 7. Divergences found today

No active divergences.
