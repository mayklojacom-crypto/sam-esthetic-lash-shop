import { createClient } from 'npm:@supabase/supabase-js@2.100.1';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.100.1/cors';
import { verifyAdminSession } from '../_shared/admin-session.ts';

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: corsHeaders });
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return reply({}, 405);
  const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const auth = req.headers.get('Authorization');
  if (!secret || !auth?.startsWith('Bearer ') || !await verifyAdminSession(auth.slice(7), secret))
    return reply({error:'Não autorizado'}, 401);
  const form = await req.formData().catch(()=>null);
  const image = form?.get('file');
  if (!(image instanceof File) || image.size < 12 || image.size > 12 * 1024 * 1024)
    return reply({error:'Arquivo inválido'}, 400);
  const header = new Uint8Array(await image.slice(0,12).arrayBuffer());
  const ascii = String.fromCharCode(...header);
  const ext = header[0] === 255 && header[1] === 216 && header[2] === 255 ? 'jpeg'
    : ascii.startsWith('\x89PNG\r\n\x1a\n') ? 'png'
    : ascii.startsWith('RIFF') && ascii.endsWith('WEBP') ? 'webp'
    : ascii.startsWith('GIF89a') || ascii.startsWith('GIF87a') ? 'gif'
    : ascii.endsWith('ftypavif') ? 'avif' : null;
  if (!ext) return reply({error:'Formato inválido'}, 415);
  const store = createClient(Deno.env.get('SUPABASE_URL')!, secret).storage.from('product-images');
  const path = crypto.randomUUID()+'.'+ext;
  const { error } = await store.upload(path, await image.arrayBuffer(), { contentType:'image/'+ext, upsert:false });
  return error ? reply({error:'Envio falhou'}, 500) : reply(store.getPublicUrl(path).data);
});
