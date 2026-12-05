ALTER TABLE public.pos_sales ADD COLUMN source_order_id uuid REFERENCES public.orders(id), ADD COLUMN freight numeric NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX pos_sales_source_order_unique ON public.pos_sales(source_order_id);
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
      IF prod.stock < qty THEN warnings := warnings || format(' Conferir estoque: % (faltam %).', prod.name, qty - prod.stock); END IF;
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
CREATE TRIGGER paid_order_into_pos AFTER INSERT OR UPDATE OF payment_status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.record_paid_order_in_pos();
CREATE OR REPLACE FUNCTION public.pos_cancel_sale(p_id uuid) RETURNS public.pos_sales LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sale public.pos_sales; it jsonb;
BEGIN
  SELECT * INTO sale FROM public.pos_sales WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Venda não encontrada'; END IF;
  IF sale.source_order_id IS NOT NULL THEN RAISE EXCEPTION 'Venda online: o cancelamento exige reembolso no Stripe, não pelo caixa'; END IF;
  IF sale.cancelled THEN RAISE EXCEPTION 'Venda já cancelada'; END IF;
  FOR it IN SELECT * FROM jsonb_array_elements(sale.items) LOOP
    UPDATE public.products SET stock = stock + (it->>'quantity')::int, updated_at = now() WHERE id = (it->>'product_id')::uuid;
  END LOOP;
  UPDATE public.pos_sales SET cancelled = true, cancelled_at = now() WHERE id = p_id RETURNING * INTO sale;
  RETURN sale;
END; $$;
REVOKE ALL ON FUNCTION public.pos_cancel_sale(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pos_cancel_sale(uuid) TO service_role;