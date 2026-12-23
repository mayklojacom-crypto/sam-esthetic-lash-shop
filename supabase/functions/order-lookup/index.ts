import { createClient } from 'npm:@supabase/supabase-js@2.100.1';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.100.1/cors';

const reply = (body: unknown, status = 200) => Response.json(body,
  { status, headers: { ...corsHeaders, 'Cache-Control': 'no-store' } });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return reply([], 405);
  const body = await req.json().catch(() => null);
  if (typeof body?.lookup !== 'string' || body.lookup.length > 96) return reply([], 400);
  let lookup = body.lookup.trim();
  if (/^[+0-9()\s.-]+$/.test(lookup)) {
    lookup = lookup.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
    if (!/^\d{10,11}$/.test(lookup)) return reply([]);
  } else if (!/^[A-Za-z0-9_-]{10,96}$/.test(lookup)) return reply([]);
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const {data,error} = await db.rpc('lookup_store_orders',{lookup});
  if (error) return reply([], 503);
  return reply(data);
});
