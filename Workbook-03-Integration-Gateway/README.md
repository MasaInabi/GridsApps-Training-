# Integration Gateway

Node.js 24, SQLite, HTTP, HMAC-SHA256 and OpenAPI.

Set READER_TOKEN, WRITER_TOKEN and WEBHOOK_SECRET to distinct, randomly generated values of at least 20 characters. Run `npm start`. Run `npm test` to exercise authorization, valid and invalid signatures, duplicate delivery and worker retry.

The webhook verifies the exact request bytes and inserts an event before responding with 202. A timed worker processes durable pending events in batches. An order update and the event's processed state commit in one transaction.

## Replay and operations

Inspect the event and order records using the event ID. Keep the original event bytes and signature in the sender's approved event tooling, then resend the original event if delivery failed. A duplicate receipt is expected if the first request succeeded. For a stuck pending event, fix the worker issue and let the same pending record retry. Escalate repeated failures and retain identifiers without recording customer data or credentials.

For public deployment use TLS, throttle client requests per bearer identity and webhook requests per provider/IP at the edge, and monitor pending-event age and counts. Apply a retry cap and dead-letter handling before running the worker against a higher-volume workload.
