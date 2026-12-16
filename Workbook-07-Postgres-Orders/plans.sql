SET search_path TO workbook_orders;
\echo Customer order history
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, status, created_at FROM orders
WHERE customer_id = 71 ORDER BY created_at DESC, id DESC LIMIT 20;

\echo Oldest open orders
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, created_at FROM orders
WHERE status = 'open' ORDER BY created_at, id LIMIT 50;

\echo Product usage by order line
EXPLAIN (ANALYZE, BUFFERS)
SELECT sum(quantity) FROM order_lines WHERE product_id = 18;
