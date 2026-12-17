# Day 72 close-six-items plan

Rows 5 and 6 are removed from this plan.

| Priority row | Items |
|---|---|
| 1 — Dish collection | 1. Add `GET /restaurants/:id/dishes`; 2. Return `Page<Dish>`; 3. Add limit/offset; 4. Remove bare-array collection responses |
| 2 — Dish edit policy | 5. Add `DishPolicy`; 6. Add `PATCH /dishes/:id`; 7. Deny cross-restaurant edits; 8. Cover the twelve policy cases |
| 3 — Logout | 9. Add `POST /auth/logout`; 10. Clear the refresh hash; 11. Add logout coverage |
| 4 — Order and status contracts | 12. Capture unit prices at order time; 13. Enforce the same-restaurant invariant; 14. Use `TRANSITIONS` with all 25 pairs and unit-named money fields |
