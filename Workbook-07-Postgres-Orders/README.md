# Production Data Model Review — Orders

PostgreSQL 18, SQL, PL/pgSQL and GitHub Actions.

## Run

Use a disposable PostgreSQL 18 database. Run psql with `-v ON_ERROR_STOP=1` for 001_schema.sql, seed.sql and reserve.sql. Run plans.sql before and after applying 002_indexes.sql, then run verify.sql. CI publishes both plans as an artifact.

## Query design

- Customer history uses a customer-first composite index with the exact timestamp and ID sort order. Compare sort nodes and buffers before and after.
- The open-order queue uses a partial index to keep finished orders outside the queue index. Compare the number of rows read to return the first 50.
- The product-usage aggregate has a covering index that can supply quantity after VACUUM updates visibility. Compare heap fetches and shared buffers.

## Concurrency and migration

The reservation locks its order first, then atomically deducts stock with a predicate. A duplicate line raises a constraint violation and rolls back its deduction. For multi-item reservations, lock products in ascending ID order and retry serialization or deadlock errors at the transaction boundary.

Deploy the schema first, then create the indexes concurrently, check that the indexes are valid, and activate the application. Run rollback_indexes.sql to remove the optional indexes while retaining data. Leave the schema in place if any application version has written records, and use a reviewed migration to reverse schema changes.
