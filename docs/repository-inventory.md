# Repository inventory

| Area | Location | Responsibility / key contents |
| --- | --- | --- |
| Application bootstrap | `src/main.ts`, `src/app.module.ts` | HTTP middleware, API versioning, validation, global request pipeline |
| Central configuration | `src/config/app.config.ts`, `.env.example` | dotenv loading, validation, defaults, and typed runtime settings |
| Authentication and users | `src/auth/`, `src/users/` | JWT login/refresh, strategies, role identities, in-memory user fixtures |
| Restaurants and dishes | `src/restaurants/`, `src/dishes/` | Public catalog, restaurant owners/states, dish listings and fixtures |
| Orders and payments | `src/orders/`, `src/payments/` | Order lifecycle, authorization policy, websocket updates, payment behavior |
| Notifications | `src/notifications/` | Mail rendering, Redis/BullMQ queue, scheduling, retry/reliability behavior |
| Support triage | `src/support/`, `prompts/`, `triage.cases.json` | Support intake, fake/provider AI classification, queue processing |
| Uploads | `src/uploads/`, `storage/` | Upload validation, local storage, image policy |
| Shared HTTP infrastructure | `src/common/` | Guards, filters, interceptors, pipes, validation, logging, paging |
| Automated tests | `src/**/*.spec.ts`, `test/` | Unit and HTTP/e2e coverage, including authorization and notification flows |
| API client acceptance | `postman/`, `requests.http` | Newman collection, local/staging templates, manual HTTP requests |
| Exercise material | `starter/` | Security probes, malformed request fixtures, seed examples, audit command |
| Operational documentation | `README.md`, `docs/`, `SECURITY.md`, `SUPPORT_TRIAGE.md` | Setup, contracts, reliability, security and support workflow |

The module dependency overview is maintained in [module-graph.mmd](module-graph.mmd). The requested physical, hand-drawn-and-photographed copy remains an explicit gap in [GAPS.md](../GAPS.md); the editable graph is not represented as a photograph.