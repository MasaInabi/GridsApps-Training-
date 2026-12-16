# Day 12 — Testing Engineering

| Risk | Test layer |
| --- | --- |
| Invalid titles | Unit boundary tests |
| Tickets disappear on restart or change across users | SQLite integration tests |
| API accepts anonymous or malformed requests | HTTP integration tests |
| User cannot create, close, or filter a ticket | Chromium end-to-end test |

Run `npm install`, then `npm run check` and `npm run coverage`. Install Chromium with `npx playwright install chromium` and run `npm run test:e2e`. CI retains the coverage summary, browser report and any failure traces.
