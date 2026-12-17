# Rehearsal demo

Target duration: under 10 minutes.

1. Install and configure:
   ```sh
   npm ci
   cp .env.example .env
   cp postman/local.example.json postman/local.json
   ```
2. Start Redis:
   ```sh
   docker compose up -d redis
   ```
3. Start the API:
   ```sh
   npm run start:dev
   ```
4. Open `http://localhost:3000/docs`, authorize with a login access token, and review one request and one error response.
5. Log in as `customer@addiseats.test`:
   ```sh
   curl -sS -X POST http://localhost:3000/api/v1/auth/login \
     -H 'content-type: application/json' \
     -d '{"email":"customer@addiseats.test","password":"Password123!"}'
   ```
6. Create an order using the access token and a request ID:
   ```sh
   curl -sS -X POST http://localhost:3000/api/v1/orders \
     -H 'authorization: Bearer REPLACE_WITH_ACCESS_TOKEN' \
     -H 'x-request-id: demo-order-001' \
     -H 'content-type: application/json' \
     -d '{"restaurantId":1,"area":"Bole","lines":[{"dishId":1,"quantity":1}],"customer":"Demo Customer","phone":"0911111111","isScheduled":false}'
   ```
7. Capture the one order through request, application, queue, and completion logs:
   ```sh
   grep 'demo-order-001' ./*.log 2>/dev/null || true
   ```
8. Run final checks:
   ```sh
   bash starter/final-check.sh
   npm run newman
   ```
