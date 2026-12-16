SET search_path TO workbook_orders;
INSERT INTO customers(email)
SELECT 'customer-' || n || '@example.test' FROM generate_series(1, 4000) AS n;
INSERT INTO products(sku, stock)
SELECT 'SKU-' || n, 1000 FROM generate_series(1, 1000) AS n;
INSERT INTO orders(customer_id, status, created_at)
SELECT 1 + (n % 4000),
  CASE WHEN n % 19 = 0 THEN 'open' WHEN n % 11 = 0 THEN 'cancelled' ELSE 'fulfilled' END,
  timestamptz '2026-12-01 00:00:00Z' - n * interval '1 minute'
FROM generate_series(1, 80000) AS n;
INSERT INTO order_lines(order_id, product_id, quantity, unit_cents)
SELECT id, 1 + id % 1000, 1 + (id % 4), 1499 FROM orders;
VACUUM (ANALYZE) orders;
VACUUM (ANALYZE) order_lines;
