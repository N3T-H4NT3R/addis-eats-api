# Route policies (2026-12-17)

`Allow` means the route is available to the role subject to the resource policy in parentheses. `Public` is unauthenticated. `Dev` routes are development-only.

| Route | Guest | Customer | Staff | Admin | Courier |
| --- | --- | --- | --- | --- | --- |
| `GET /` | Public | Public | Public | Public | Public |
| `GET /health` | Public | Public | Public | Public | Public |
| `GET /restaurants` | Public | Public | Public | Public | Public |
| `GET /restaurants/:id` | Public | Public | Public | Public | Public |
| `POST /restaurants/:id/image` | Deny | Deny | Own restaurant only | Allow | Deny |
| `GET /dishes` | Public | Public | Public | Public | Public |
| `GET /dishes/:id` | Public | Public | Public | Public | Public |
| `POST /dishes` | Deny | Deny | Staff/admin | Allow | Deny |
| `PATCH /dishes/:id` | Deny | Deny | Own restaurant only | Allow | Deny |
| `POST /dishes/:id/image` | Deny | Deny | Own dish/restaurant only | Allow | Deny |
| `GET /restaurants/:id/dishes` | Public | Public | Public | Public | Public |
| `GET /restaurants/:id/dishes/:dishId` | Public | Public | Public | Public | Public |
| `GET /orders` | Deny | Visible own orders | Visible own restaurant orders | All | Visible assigned orders |
| `GET /orders/:id` | Deny | Own order | Own restaurant order | All | Assigned order |
| `POST /orders` | Deny | Allow | Allow | Allow | Deny |
| `PATCH /orders/:id/status` | Deny | Deny | Own restaurant and transition | Allow | Assigned order and transition |
| `PATCH /orders/:id/cancel` | Deny | Own order | Own restaurant order | Allow | Deny |
| `DELETE /orders/:id` | Deny | Deny | Deny | Allow | Deny |
| `GET /restaurants/:id/orders` | Deny | Deny | Own restaurant only | Allow | Deny |
| `POST /auth/register` | Public | Public | Public | Public | Public |
| `POST /auth/login` | Public | Public | Public | Public | Public |
| `POST /auth/refresh` | Public | Public | Public | Public | Public |
| `GET /auth/me` | Deny | Allow | Allow | Allow | Allow |
| `POST /auth/logout` | Deny | Allow | Allow | Allow | Allow |
| `POST /support-messages` | Public | Public | Public | Public | Public |
| `GET /support-messages/:id` | Public UUID/unguessable id | Public UUID/unguessable id | Public UUID/unguessable id | Public UUID/unguessable id | Public UUID/unguessable id |
| `GET /_dev/block`, `/_dev/block-worker`, `/_dev/boom` | Dev/Public in development | Dev/Public in development | Dev/Public in development | Dev/Public in development | Dev/Public in development |

WebSocket namespaces: `/orders` authenticates the bearer token; `/dishes` authenticates the bearer token and joins staff to `restaurant:<restaurantId>`. Dish updates are emitted only to the updated dish's restaurant room.
