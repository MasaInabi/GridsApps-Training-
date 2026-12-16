# Node Integration Service

Node.js 24, TypeScript type stripping, native Fetch, HTTP and Streams.

Run `npm start` with Node.js 24. Set PORT, RATES_URL, or REQUEST_TIMEOUT_MS to override the defaults. The service listens on localhost port 3000 and integrates with Frankfurter's exchange-rate API.

GET /rates returns validated JSON. GET /rates.csv streams CSV using pipeline. GET /health/live and /health/ready expose health. The app propagates cancellation and emits logs with a request ID, duration and response status. SIGINT and SIGTERM stop accepting connections and allow in-flight work to finish.

Run `npm test`. The integration test supplies a deterministic upstream and checks a delayed request, health, JSON and the CSV stream.
