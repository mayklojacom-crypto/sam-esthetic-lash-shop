import { stripe } from '../_shared/stripe.ts';

// Stripe calls this when a Checkout payment settles (e.g. Pix paid after the customer left).
// The payload is never trusted: the event is re-fetched from Stripe by id, and the order is
// confirmed by confirm-stripe-payment, which re-checks the session (paid, BRL, exact total).
const EVENTS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded'];
Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method', { status: 405 });
  try {
    const body = await req.json().catch(() => null);
    const id = body?.id;
    if (typeof id !== 'string' || !/^evt_[A-Za-z0-9]+$/.test(id)) return new Response('bad event', { status: 400 });
    const evt = await stripe(`events/${id}`);
    if (!EVENTS.includes(evt.type)) return new Response('ignored', { status: 200 });
    const ref = evt.data?.object?.client_reference_id;
    if (typeof ref !== 'string' || !/^order_[0-9a-f-]{36}$/.test(ref)) return new Response('no ref', { status: 200 });
    const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/confirm-stripe-payment`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ external_reference: ref }),
    });
    const out = await r.json().catch(() => ({}));
    console.log('stripe-webhook', evt.type, ref, out?.status);
    return new Response('ok', { status: r.ok ? 200 : 500 });
  } catch (e) {
    console.error('stripe-webhook', e);
    return new Response('error', { status: 500 });
  }
});
