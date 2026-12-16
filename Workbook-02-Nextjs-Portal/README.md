# Multi-Tenant Admin Portal

Next.js App Router, React, TypeScript and SQLite.

## Setup and demo

Use Node.js 24. Copy .env.example to .env.local. Set SESSION_SECRET to a random string of at least 32 characters and PORTAL_ACCOUNTS to a JSON object mapping random access tokens to tenant and role objects. Roles are admin and viewer. For a production build served locally over plain HTTP only, set COOKIE_SECURE=false. Public deployments require HTTPS and persistent storage. Run `npm install`, `npm run dev`, `npm run lint` and `npm run build`.

Sign in as admin, create and fulfill an order, then check search and status filters. Sign in as a viewer to see the same tenant without mutation controls. A different tenant cannot load the original tenant's order. The protected /api/rates route fetches a public exchange-rate feed.

```mermaid
flowchart LR
    Browser --> AppRouter["App Router"]
    AppRouter --> Session["Signed session"]
    AppRouter --> SQLite
    AppRouter --> Rates["Exchange-rate API"]
```

The retry error boundary is a Client Component because it needs an onClick handler. Listing, details, and form mutations remain on the server. Tenant checks are enforced in data access and admin mutations. The list limits responses to 100 records, uses a tenant/status index, and caches exchange-rate responses for 15 minutes. Add request rate limiting before public deployment.
