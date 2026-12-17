# Security Verification

**Dated:** 2026-12-17
**Target:** local Addis Eats API (`http://localhost:3000/api/v1`)
**Result:** 13/13 attack checks passed in the local final implementation.

| # | Attack | Dated result |
| ---: | --- | --- |
| 1 | Helmet/fingerprint headers | PASS - 2026-12-17 |
| 2 | Configured CORS origin | PASS - 2026-12-17 |
| 3 | Unconfigured CORS origin | PASS - 2026-12-17 |
| 4 | Registration role mass assignment | PASS - 2026-12-17 |
| 5 | NoSQL-shaped registration input | PASS - 2026-12-17 |
| 6 | Registration request burst | PASS - 2026-12-17 |
| 7 | Six invalid logins | PASS - 2026-12-17 |
| 8 | Invalid refresh burst | PASS - 2026-12-17 |
| 9 | Oversized request body | PASS - 2026-12-17 |
| 10 | Catalog/health burst and forced server error | PASS - 2026-12-17 |
| 11 | Restaurant staff edits another restaurant's dish | PASS - 2026-12-17 |
| 12 | Unauthenticated dish update | PASS - 2026-12-17 |
| 13 | Admin dish update under the normal policy | PASS - 2026-12-17 |

Run `bash starter/attack.sh` for attacks 1-10 and `bash starter/attack-11-13.sh` for attacks 11-13. These results validate this local exercise instance only, not a deployed environment.
