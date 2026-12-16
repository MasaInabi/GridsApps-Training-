-- Run outside a transaction so index creation permits concurrent writes.
CREATE INDEX CONCURRENTLY orders_customer_history
  ON workbook_orders.orders(customer_id, created_at DESC, id DESC);
CREATE INDEX CONCURRENTLY orders_open_queue
  ON workbook_orders.orders(created_at, id) WHERE status = 'open';
CREATE INDEX CONCURRENTLY lines_product_usage
  ON workbook_orders.order_lines(product_id) INCLUDE (quantity);
