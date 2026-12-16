WITH customer AS (
  INSERT INTO customers(name) VALUES ('Cedar Studio') RETURNING id
), demo_order AS (
  INSERT INTO orders(customer_id) SELECT id FROM customer RETURNING id
)
INSERT INTO products(name, stock) VALUES ('Field notebook', 25);
