import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { validatedPayment } from '../_shared/validated-payment.ts';
import { stripe } from '../_shared/stripe.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const PUBLIC_ORIGIN = 'https://samestheticlash.shop';
const ALLOWED = new Set([PUBLIC_ORIGIN, 'https://www.samestheticlash.shop', 'https://lash-glam-shop.lovable.app',
  'https://id-preview--e6490a71-39f9-4221-ade0-cd00fc5d911d.lovable.app', 'http://localhost:8080']);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método inválido' }, 405);
  try {
    const url = Deno.env.get('SUPABASE_URL'); const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !key) throw new Error('Pagamento não configurado');
    const db = createClient(url, key);
    const priced = await validatedPayment(await req.json(), db, key);
    const { items, customer, total } = priced;
    if (Math.round(priced.expectedTotal * 100) !== Math.round(total * 100)) return json({ error: 'O valor foi atualizado. Confira o total e confirme novamente.', code: 'TOTAL_CHANGED', pricing: { subtotal: priced.subtotal, discount: priced.discount, freight: priced.freight, total } }, 409);
    const origin = priced.siteUrl && ALLOWED.has(new URL(priced.siteUrl).origin) ? new URL(priced.siteUrl).origin : PUBLIC_ORIGIN;
    const ref = `order_${crypto.randomUUID()}`;
    const { error: insertError } = await db.from('orders').insert({ external_reference: ref, customer_name: customer.name, customer_phone: customer.phone,
      customer_address: customer.address, customer_notes: customer.notes || '', customer_cpf: customer.cpf || '', items, total, payment_status: 'pending' });
    if (insertError) { console.error('Order insert failed', insertError); throw new Error('Não foi possível registrar o pedido'); }
    const description = items.map((i: any) => `${i.quantity}x ${i.name}`).join(', ').slice(0, 450);
    const session = await stripe('checkout/sessions', { method: 'POST', idempotencyKey: `checkout-${ref}`, body: {
      mode: 'payment', customer_email: customer.email, client_reference_id: ref, metadata: { external_reference: ref },
      payment_intent_data: { metadata: { external_reference: ref } },
      line_items: { 0: { quantity: 1, price_data: { currency: 'brl', unit_amount: Math.round(total * 100), product_data: { name: 'Pedido Sam Esthetic', description } } } },
      success_url: `${origin}/pagamento/status?ref=${ref}`,
      cancel_url: `${origin}/checkout`,
      locale: 'pt-BR',
    } });
    await db.from('orders').update({ payment_id: session.id }).eq('external_reference', ref);
    return json({ url: session.url, external_reference: ref, total, freight: priced.freight });
  } catch (e) {
    console.error('create-stripe-checkout', e);
    return json({ error: e instanceof Error ? e.message : 'Não foi possível iniciar o pagamento' }, 400);
  }
});
