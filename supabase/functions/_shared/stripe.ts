// Minimal Stripe REST client (form-encoded). Uses the owner's own test/live secret key.
export function stripeKey() {
  const key = Deno.env.get('STRIPE_LIVE_API_KEY') || Deno.env.get('STRIPE_TEST_API_KEY');
  if (!key) throw new Error('Pagamento com cartão não configurado');
  return key;
}

function encode(obj: Record<string, unknown>, prefix = '', out: string[] = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') encode(v as Record<string, unknown>, key, out);
    else out.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`);
  }
  return out.join('&');
}

export async function stripe(path: string, init: { method?: string; body?: Record<string, unknown>; idempotencyKey?: string } = {}) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${stripeKey()}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      ...(init.idempotencyKey ? { 'Idempotency-Key': init.idempotencyKey } : {}),
    },
    ...(init.body ? { body: encode(init.body) } : {}),
  });
  const data = await res.json();
  if (!res.ok) {
    console.error(`Stripe ${path} failed [${res.status}]:`, JSON.stringify(data?.error ?? data));
    throw new Error(data?.error?.message || 'Falha ao falar com o Stripe');
  }
  return data;
}
