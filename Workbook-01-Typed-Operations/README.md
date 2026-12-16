# Typed Operations Dashboard

React, TypeScript, Vite, Zod, Vitest and ESLint.

## Run

Use Node.js 24. Run `npm install` and `npm run dev`. Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` to verify.

## Architecture

The reducer owns the validated operation data and request status. The form uses native input state and reports validation errors. Generic table components receive derived rows and typed column renderers. Zod validates unknown JSON at the API boundary and checks order-to-customer references.

## Assumptions

The demo uses bundled, fictional operation data. Customer additions are session-only. Values are displayed in USD.

The dashboard screenshot is available as a workflow artifact under [Workbook 01 Dashboard](https://github.com/MasaInabi/GridsApps-Training-/actions/workflows/workbook-01.yml).
