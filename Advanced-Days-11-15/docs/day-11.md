# Support Queue

## Day 11 ΓÇö Integration and threat checklist

The browser sends requests to a same-origin Node.js API. SQLite persists tickets. Each query and update uses the authenticated account as the owner.

| Threat | Control |
| --- | --- |
| Anonymous access and cross-account changes | Bearer tokens and owner predicates on reads and writes |
| SQL injection | Parameter binding for owner, title, and ID |
| Script injection | User text rendered with textContent and a same-origin content policy |
| Cross-site requests | Explicit bearer headers and no cross-origin access configuration |
| Oversized or malformed inputs | JSON media type, request timeout, body and title limits |
| Token disclosure | Environment-supplied tokens, in-memory browser session, no response caching |

