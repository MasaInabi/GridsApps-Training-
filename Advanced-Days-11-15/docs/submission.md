# Support Queue

## Day 11 — Integration and threat checklist

The browser sends requests to a same-origin Node.js API. SQLite persists tickets. Each query and update uses the authenticated account as the owner.

| Threat | Control |
| --- | --- |
| Anonymous access and cross-account changes | Bearer tokens and owner predicates on reads and writes |
| SQL injection | Parameter binding for owner, title, and ID |
| Script injection | User text rendered with textContent and a same-origin content policy |
| Cross-site requests | Explicit bearer headers and no cross-origin access configuration |
| Oversized or malformed inputs | JSON media type, request timeout, body and title limits |
| Token disclosure | Environment-supplied tokens, in-memory browser session, no response caching |

Before public deployment use HTTPS, upstream rate limits, managed credentials and logging. The demo binds to loopback on the host.

## Day 12 — Test pyramid

- Unit tests cover title normalization and validation boundaries.
- Integration tests cover SQLite persistence and owner-scoped mutations.
- System tests exercise the entry page, HTTP API, bad requests and the create/close/filter workflow.

Run `npm run check` and `npm test` from the project directory with Node.js 24.

## Day 13 — Containers and CI

Set the environment variable `TICKET_ACCOUNTS` to a JSON object mapping account names to distinct tokens of at least 16 characters. Generate tokens randomly and keep them out of Git. Run `docker compose up --build`. Open http://localhost:3000. The Compose volume keeps tickets across container restarts.

The pull request workflow runs syntax checks, the test suite, Docker build and a Compose HTTP smoke check.

## Day 14 — Scoped issue

The issue was to let users filter their own tickets by status. The plan was to reuse the owner-scoped list, validate a status query parameter on the server and expose the three allowed states in the browser. Changes stayed in the ticket list, UI and request tests. Checks cover invalid filters, both status values and isolation between accounts. A large queue would need pagination.

## Day 15 — Demo preparation

For a local demo without Docker, set `TICKET_ACCOUNTS` as described above and run `npm start`. Open http://localhost:3000, sign in, create a ticket, close it, then switch between the Open and Closed filters. Restart the server and sign back in to show persistence. Sign in with a second account to verify the queues are independent.

The company-assigned issue and official exam are separate inputs.
