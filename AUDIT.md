# Repository integration audit

Counts compare the repository at the start of this exercise with the current working tree. Search counts were measured from tracked application/test/starter files; environment baseline was the 18 direct `process.env` references found in `src/`. The command `npm run audit` reproduces the current counts. The non-zero rows below are intentional and each is explained.

| # | Audit check | Before | After | Note for non-zero count |
| --- | --- | ---: | ---: | --- |
| 1 | `process.env` outside `src/config/app.config.ts` | 18 | 0 | All runtime environment reads now live in the central validated configuration module. |
| 2 | Circular-reference helper in application and tests | 0 | 0 | None; module direction is explicit and acyclic. |
| 3 | API-key guard identifier in application and tests | 0 | 0 | None; authentication uses the existing JWT guard. |
| 4 | Direct console calls in application and exercise helpers | 2 | 0 | The two old matches were output snippets in helper scripts; both now use `process.stdout.write`. |
| 5 | Environment variables documented in `.env.example` | 7 | 13 | All 13 supported settings are listed; the six added settings include mail output, app URL, upload storage, and the optional AI provider settings. |
| 6 | Environment fields validated by central config | 0 | 13 | These are intentional reads for mode, port, log level, CORS, secrets, Redis, mail, app URL, uploads, and AI provider settings. |
| 7 | Global guard registrations | 5 | 5 | Five ordered global guards enforce JWT, roles, order policy, throttling, and upload policy. |
| 8 | Global interceptor registrations | 2 | 2 | Logging and timeout interceptors remain the intended cross-cutting pair. |
| 9 | Global exception filters | 1 | 1 | One global filter preserves the standard error response shape. |
| 10 | User seed records | 4 | 5 | Five fixtures provide two customer-only accounts plus customer/staff, admin, and courier roles. |
| 11 | Order seed records | 14 | 14 | Fourteen deterministic orders cover all five lifecycle statuses; the extra rows intentionally exercise varied identities and states. |
| 12 | Direct console calls in application source | 0 | 0 | None; the logger abstraction remains the application logging path. |

The recorded before values for rows 1 and 4 were captured from the pre-change workspace search; rows 5 and 10 were counted from their starter files. Other before values were zero or the existing provider/fixture counts. The audit is a code/inventory check, not a penetration test or a production readiness certification.

## Checkpoint 2 — source audit

These are counts from this repository at the start of Checkpoint 2 and after this checkpoint's changes. The example baseline in the exercise prompt (including 9 environment reads, 4 source `console.log` calls, 7 TODO/FIXME markers, one API-key guard, one circular dependency, and three formatting implementations) does not match the repository state inspected here: the earlier integration work had already centralized configuration and removed the forbidden identifiers, and there were no outstanding TODO/FIXME markers or duplicate ETB formatter implementations. Counts below are therefore the observed values, not copied sample values.

| Check | Before | After | Note |
| --- | ---: | ---: | --- |
| `process.env` outside `src/config/app.config.ts` | 0 | 0 | Configuration was already centralized before this checkpoint; the audit script independently confirms no direct reads elsewhere in `src/`. |
| `console.log` in `src/` | 0 | 0 | No application calls existed at checkpoint start or remain. Starter helper output is checked separately in the main audit. |
| TODO / FIXME in source and tests | 0 | 0 | No markers were present; none needed a keep/remove decision. No placeholder markers were added just to meet the sample count. |
| API-key guard identifier | 0 | 0 | No such guard existed at checkpoint start; JWT authentication is the active guard. |
| Circular-reference helper | 0 | 0 | No `forwardRef` use or circular module wiring existed to replace; existing order events remain explicit. |
| ETB formatter implementations | 1 | 1 | The existing `formatEtb()` helper in `src/common/` is the sole formatter and remains the only implementation; notification output uses it. |
| Distinct API error envelope builders | 2 | 1 | HTTP and WebSocket denial payloads previously differed. Both now use `createApiError()`; the single envelope has `statusCode`, `message`, `path`, `timestamp`, and `requestId`. |

Run `npm run audit` to reproduce the after-counts. Formatter behavior is covered in `src/common/format-etb.spec.ts`; the live WebSocket e2e test asserts the complete five-key denial envelope. The HTTP API contract remains documented in [docs/api-standard.md](docs/api-standard.md).