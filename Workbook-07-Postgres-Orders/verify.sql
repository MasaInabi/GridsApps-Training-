SET search_path TO workbook_orders;
BEGIN;
DO $$
DECLARE
  original integer;
BEGIN
  SELECT stock INTO original FROM products WHERE id = 1;
  PERFORM reserve_product(19, 1, 5, 1200);
  IF (SELECT stock FROM products WHERE id = 1) <> original - 5 THEN
    RAISE EXCEPTION 'Wrong stock after reservation';
  END IF;
  BEGIN
    PERFORM reserve_product(19, 1, 1, 1200);
    RAISE EXCEPTION 'Expected duplicate rejection';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;
  IF (SELECT stock FROM products WHERE id = 1) <> original - 5 THEN
    RAISE EXCEPTION 'Stock changed after duplicate reservation';
  END IF;
END;
$$;
ROLLBACK;
