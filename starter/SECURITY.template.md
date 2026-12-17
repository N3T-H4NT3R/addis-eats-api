# Day 63 Security Findings

Target: local Day 63 Addis Eats API (`BASE_URL` from `starter/attack.sh`)

| # | Attack | Expected result | Actual result | Change / evidence |
| ---: | --- | --- | --- | --- |
| 1 | Helmet / fingerprint headers | HSTS; no `X-Powered-By` |  |  |
| 2 | Configured CORS origin | Allowed with credentials |  |  |
| 3 | Unconfigured CORS origin | No allow-origin header |  |  |
| 4 | Registration role mass assignment | 400 |  |  |
| 5 | NoSQL-shaped registration input | 400 |  |  |
| 6 | Registration request burst | 429 + `Retry-After` |  |  |
| 7 | Six invalid logins | Sixth request 429 + `Retry-After` + request id |  |  |
| 8 | Invalid refresh burst | 429 + `Retry-After` |  |  |
| 9 | Oversized request body | 413; no stack details |  |  |
| 10 | Catalog/health burst and forced server error | 400 reads okay; health skipped; generic stack-free 500 |  |  |

Run `starter/attack.sh` against the local Day 63 API and replace each blank with the observed result. Do not record a check as passed unless it was run.
