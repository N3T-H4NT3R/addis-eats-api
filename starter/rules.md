# Order authorization rules

The matrix runs six rules for each seeded identity against orders 1 and 2. Order 1 belongs to customer 1; order 2 belongs to customer 2. The courier is assigned to both. The staff seed also has the customer role so the two customer collection counts can be checked with the four-user fixture.

| User | Read 1 | Read 2 | Cancel 1 | Cancel 2 | Update status 1 | Update status 2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| customer (id 1) | 200 | 404 | 200 | 404 | 403 | 404 |
| staff (id 2) | 200 | 200 | 200 | 200 | 200 | 200 |
| admin (id 3) | 200 | 200 | 200 | 200 | 200 | 200 |
| courier (id 4) | 200 | 200 | 403 | 403 | 200 | 200 |

`404` is deliberate for a caller without read access: the API hides the existence of another customer's order. A caller who can read the order but cannot perform an action receives `403`. Staff bypasses all three policy actions; admin has all three actions; customers can read/cancel their own pending orders; couriers can read and update assigned orders but cannot cancel them.