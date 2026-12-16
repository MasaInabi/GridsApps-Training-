# NestJS Orders Service

NestJS 12, TypeScript, PostgreSQL and OpenAPI.

Set DATABASE_URL to the PostgreSQL connection string. Set separate, randomly generated OPERATIONS_TOKEN and WEBHOOK_SECRET values of at least 24 characters. Run `npm install`, `npm run build`, `npm start`, and `npm test`. Use a disposable database for testing. The HTTP end-to-end test runs when DATABASE_URL is configured.

GET and POST /orders require a bearer token. POST /events/order-fulfilled verifies the request HMAC and idempotently sets the order status. GET /openapi.json returns the interface document. The service maps invalid input and missing records to HTTP exceptions and logs processed order IDs.
