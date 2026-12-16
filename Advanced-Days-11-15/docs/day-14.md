# Day 14 - Agent-assisted queue search

## Scope and plan

Add a ticket-title search that works with the existing status filter. Matching ignores case and leading or trailing spaces. Searching an empty queue should keep its existing empty message. No change to the API contract, storage or authentication.

1. Keep the tickets returned by the current status-filter request in view state.
2. Derive visible rows from that result and the query without another network request.
3. Cover combined filtering and empty results in the browser workflow.

## Agent prompt

Add an accessible ticket-title search. Preserve owner isolation and status filtering. Use DOM text rendering and run existing checks before changing any API or database code.
