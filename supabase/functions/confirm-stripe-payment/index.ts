import { createClient } from 'npm:@supabase/supabase-js@2.100.1';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.100.1/cors';
import { stripe } from '../_shared/stripe.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

// Confirms a Stripe Checkout payment from Stripe's own record; the browser only names the order.
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { external_reference: ref } = await req.json().catch(() => ({}));
    if (typeof ref !== 'string' || !/^order_[0-9a-f-]{36}$/.test(ref)) return json({ error: 'Pedido inválido' }, 400);
    const url = Deno.env.get('SUPABASE_URL'); const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !key) throw new Error('Serviço indisponível');
    const db = createClient(url, key);
    const { data: order, error: lookupError } = await db.from('orders').select('payment_id,payment_status,total').eq('external_reference', ref).maybeSingle();
    if (lookupError) throw lookupError;
    if (!order?.payment_id?.startsWith('cs_')) return json({ status: 'unknown' });
    if (order.payment_status === 'approved') return json({ status: 'approved' });
    const s = await stripe(`checkout/sessions/${order.payment_id}`);
    const ok = s.payment_status === 'paid' && s.currency === 'brl' && s.client_reference_id === ref && s.amount_total === Math.round(Number(order.total) * 100);
    if (!ok) return json({ status: s.status === 'expired' ? 'cancelled' : 'pending' });
    const { data: changed, error: approvalError } = await db.from('orders').update({ payment_status: 'approved', updated_at: new Date().toISOString() })
      .eq('external_reference', ref).neq('payment_status', 'approved').select('id');
    if (approvalError) throw approvalError;
    if (changed?.length) {
      fetch(`${url}/functions/v1/generate-order-pdf`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({ external_reference: ref }) }).catch(e => console.error('PDF (non-blocking)', e));
    }
    return json({ status: 'approved' });
  } catch (e) {
    console.error('confirm-stripe-payment', e);
    return json({ error: 'Não foi possível confirmar o pagamento agora' }, 500);
  }
});
