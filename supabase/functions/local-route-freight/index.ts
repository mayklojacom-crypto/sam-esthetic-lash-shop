import { corsHeaders } from 'npm:@supabase/supabase-js@2.100.1/cors';
import { FREIGHT_VERSION, routePrice, signQuote, type FreightQuote } from '../_shared/freight-quote.ts';
import { routeForCep } from './routes.ts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const cache = new Map<string, { street: string; neighborhood: string; until: number }>();

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método inválido' }, 405);
  const body = await req.json().catch(() => null);
  const cep = String(body?.cep ?? '').trim().replace(/^(\d{5})-(\d{3})$/, '$1$2');
  const number = typeof body?.number === 'string' ? body.number.trim() : '';
  if (!/^\d{8}$/.test(cep) || !number || number.length > 10 || /[\x00-\x1f]/.test(number))
    return json({ error: 'Confira o CEP e o número' }, 400);
  const route = routeForCep(cep);
  if (!route) return json({ error: 'Sem rota para este CEP' }, 422);
  const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!secret) return json({ error: 'Confirmação de frete indisponível' }, 503);
  try {
    let addr = cache.get(cep);
    if (!addr || addr.until <= Date.now()) {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(8500) });
      if (!res.ok) return json({ error: 'Consulta de CEP indisponível' }, 502);
      const data = await res.json();
      if (data?.erro || data?.uf !== 'GO' || data?.ibge !== route.ibge ||
          String(data?.cep).replace('-', '') !== cep || !data?.logradouro?.trim())
        return json({ error: 'Não foi possível confirmar a rua e a cidade' }, 422);
      addr = { street: data.logradouro.trim(), neighborhood: data.bairro ?? '', until: Date.now() + 6 * 3600_000 };
      if (cache.size >= 500) cache.delete(cache.keys().next().value!);
      cache.set(cep, addr);
    }
    const quote: FreightQuote = { version: FREIGHT_VERSION, expiresAt: Date.now() + 6 * 3600_000,
      cep, number, street: addr.street, neighborhood: addr.neighborhood, city: route.city, state: 'GO',
      distanceMeters: route.distanceMeters };
    return json({ distanceKm: quote.distanceMeters / 1000, price: routePrice(quote.distanceMeters),
      quoteToken: await signQuote(quote, secret), expiresAt: quote.expiresAt });
  } catch {
    return json({ error: 'Não foi possível consultar o frete agora' }, 502);
  }
});
