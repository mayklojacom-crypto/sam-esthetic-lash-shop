-- Apply only after checking imported sales, stock and payment totals.
begin;
create trigger paid_order_into_pos after insert or update of payment_status on public.orders
for each row execute function public.record_paid_order_in_pos();

-- Only the server-side order-lookup function can execute this search.
create function public.lookup_store_orders(lookup text)
returns table(id uuid, external_reference text, payment_status text, total numeric, items jsonb, created_at timestamptz)
language sql stable security invoker set search_path='' as $$
 select o.id, o.external_reference, o.payment_status, o.total, o.items, o.created_at
 from public.orders o
 where (length(lookup) between 10 and 96 and lookup=o.external_reference)
    or (lookup ~ '^[0-9]{10,11}$' and
      (regexp_replace(o.customer_phone,'[^0-9]','','g') in (lookup,'55'||lookup)
       or (length(lookup)=11 and regexp_replace(o.customer_cpf,'[^0-9]','','g')=lookup)))
 order by o.created_at desc limit 10
$$;
revoke all on function public.lookup_store_orders(text) from public, anon, authenticated;
grant execute on function public.lookup_store_orders(text) to service_role;
commit;
