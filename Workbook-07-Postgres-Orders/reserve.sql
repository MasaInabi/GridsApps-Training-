SET search_path TO workbook_orders;
CREATE OR REPLACE FUNCTION reserve_product(
  requested_order bigint, requested_product bigint, requested_quantity integer, requested_unit_cents integer
) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF requested_quantity IS NULL OR requested_quantity <= 0 OR requested_unit_cents IS NULL OR requested_unit_cents < 0 THEN
    RAISE EXCEPTION 'Invalid reservation quantity or unit price';
  END IF;

  PERFORM id FROM orders WHERE id = requested_order AND status = 'open' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order is unavailable'; END IF;

  UPDATE products SET stock = stock - requested_quantity
  WHERE id = requested_product AND stock >= requested_quantity;
  IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient stock'; END IF;

  INSERT INTO order_lines(order_id, product_id, quantity, unit_cents)
  VALUES (requested_order, requested_product, requested_quantity, requested_unit_cents);
END;
$$;
