CREATE OR REPLACE FUNCTION public.record_paid_order_in_pos() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE it jsonb; lines jsonb := '[]'::jsonb; sub numeric := 0; disc numeric := 0; shipping numeric := 0; prod record; qty integer; price numeric; warnings text := '';
BEGIN
  IF NEW.payment_status IS DISTINCT FROM 'approved' THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' THEN
    IF OLD.payment_status = 'approved' THEN RETURN NEW; END IF;
  END IF;
  IF EXISTS (SELECT 1 FROM public.pos_sales WHERE source_order_id = NEW.id) THEN RETURN NEW; END IF;
  FOR it IN SELECT value FROM jsonb_array_elements(NEW.items) ORDER BY value->>'id' LOOP
    qty := (it->>'quantity')::integer; price := (it->>'price')::numeric;
    IF qty IS NULL OR qty < 1 OR price IS NULL THEN RAISE EXCEPTION 'Itens do pedido inválidos'; END IF;
    IF it->>'id' = 'discount' THEN
      disc := disc - round(price * qty, 2);
    ELSIF it->>'id' = 'freight' THEN
      shipping := shipping + round(price * qty, 2);
    ELSE
      IF price < 0 THEN RAISE EXCEPTION 'Preço do pedido inválido'; END IF;
      SELECT id, name, stock INTO prod FROM public.products WHERE id = (it->>'id')::uuid FOR UPDATE;
      IF NOT FOUND THEN RAISE EXCEPTION 'Produto do pedido não encontrado'; END IF;
      IF prod.stock < qty THEN warnings := warnings || format(' Conferir estoque: %s (faltam %s).', prod.name, qty - prod.stock); END IF;
      UPDATE public.products SET stock = greatest(0, stock - qty), updated_at = now() WHERE id = prod.id;
      lines := lines || jsonb_build_object('product_id', prod.id, 'name', it->>'name', 'unit_price', price, 'quantity', qty, 'line_total', round(price * qty, 2));
      sub := sub + round(price * qty, 2);
    END IF;
  END LOOP;
  IF jsonb_array_length(lines) = 0 OR disc < 0 OR shipping < 0 OR round(sub - disc + shipping, 2) <> NEW.total THEN RAISE EXCEPTION 'Total do pedido inconsistente'; END IF;
  INSERT INTO public.pos_sales (source_order_id, items, subtotal, discount, freight, total, payment_method, notes, created_by)
  VALUES (NEW.id, lines, sub, disc, shipping, NEW.total, 'stripe', 'Pedido online ' || NEW.external_reference || warnings, 'checkout-online');
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.record_paid_order_in_pos() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_paid_order_in_pos() TO service_role;