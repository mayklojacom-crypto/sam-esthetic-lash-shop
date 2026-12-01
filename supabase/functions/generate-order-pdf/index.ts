import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { PDFDocument, StandardFonts, rgb } from 'npm:pdf-lib@1.17.1';

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const brl = (n: number) => 'R$ ' + n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
// Standard PDF fonts only cover Latin-1; drop emojis and other symbols instead of crashing.
const safe = (s: unknown) => String(s ?? '').replace(/[–—]/g, '-').replace(/[^\x20-\x7E\xA0-\xFF]/g, '').trim();

const PINK = rgb(0.75, 0.2, 0.62), DARK = rgb(0.18, 0.12, 0.2), MUTED = rgb(0.45, 0.4, 0.47), LIGHT = rgb(0.98, 0.93, 0.97), LINE = rgb(0.9, 0.84, 0.89);

async function buildPdf(o: any) {
  const doc = await PDFDocument.create();
  const reg = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page = doc.addPage([595, 842]);
  const W = 595, M = 48;
  let y = 842;
  const text = (t: string, x: number, yy: number, size = 10, f = reg, color = DARK) => page.drawText(safe(t), { x, y: yy, size, font: f, color });
  const wrap = (t: string, max: number, size: number, f = reg) => {
    const words = safe(t).split(/\s+/); const out: string[] = []; let cur = '';
    for (const w of words) { const n = cur ? cur + ' ' + w : w; if (f.widthOfTextAtSize(n, size) > max && cur) { out.push(cur); cur = w; } else cur = n; }
    if (cur) out.push(cur); return out.length ? out : [''];
  };
  const right = (t: string, xr: number, yy: number, size = 10, f = reg, color = DARK) => text(t, xr - f.widthOfTextAtSize(safe(t), size), yy, size, f, color);

  // Header band
  page.drawRectangle({ x: 0, y: 842 - 110, width: W, height: 110, color: PINK });
  text('Sam Esthetic', M, 790, 26, bold, rgb(1, 1, 1));
  text('Lash Design  ·  Goiânia e Aparecida de Goiânia', M, 770, 10, reg, rgb(1, 0.92, 0.98));
  right('COMPROVANTE DE PEDIDO', W - M, 792, 11, bold, rgb(1, 1, 1));
  const paid = o.payment_status === 'approved';
  right(paid ? 'PAGAMENTO CONFIRMADO' : 'AGUARDANDO PAGAMENTO', W - M, 774, 9, reg, rgb(1, 0.92, 0.98));
  y = 700;

  // Order meta
  const created = new Date(o.created_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const meta: [string, string][] = [['Pedido', '#' + String(o.id).slice(0, 8).toUpperCase()], ['Data', created], ['Status', paid ? 'Pago' : 'Pendente']];
  meta.forEach(([k, v], i) => { const x = M + i * 170; text(k.toUpperCase(), x, y, 8, bold, MUTED); text(v, x, y - 14, 11, bold); });
  y -= 44;

  // Customer box
  const addr = wrap(o.customer_address || '-', W - 2 * M - 110, 10);
  const rows: [string, string[]][] = [['Cliente', [o.customer_name || '-']], ['Telefone', [o.customer_phone || '-']], ['Endereço', addr]];
  if (o.customer_notes) rows.push(['Observações', wrap(o.customer_notes, W - 2 * M - 110, 10)]);
  const boxH = 30 + rows.reduce((h, [, l]) => h + l.length * 14 + 4, 0);
  page.drawRectangle({ x: M, y: y - boxH, width: W - 2 * M, height: boxH, color: LIGHT, borderColor: LINE, borderWidth: 1 });
  text('DADOS DE ENTREGA', M + 14, y - 18, 8, bold, PINK);
  let yy = y - 36;
  for (const [k, lines] of rows) { text(k, M + 14, yy, 10, bold, MUTED); lines.forEach((l, i) => text(l, M + 110, yy - i * 14, 10)); yy -= lines.length * 14 + 4; }
  y -= boxH + 28;

  // Items table
  const items: any[] = Array.isArray(o.items) ? o.items : [];
  const products = items.filter(i => i.id !== 'freight' && Number(i.price) >= 0);
  const adjustments = items.filter(i => !products.includes(i));
  const cQ = M + 300, cU = M + 390, cT = W - M;
  page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: 22, color: PINK });
  text('PRODUTO', M + 10, y, 8, bold, rgb(1, 1, 1)); right('QTD', cQ + 20, y, 8, bold, rgb(1, 1, 1));
  right('UNITÁRIO', cU + 20, y, 8, bold, rgb(1, 1, 1)); right('TOTAL', cT - 10, y, 8, bold, rgb(1, 1, 1));
  y -= 26;
  let sub = 0;
  products.forEach((it, idx) => {
    const name = it.size ? `${it.name} (${it.size})` : it.name;
    const lines = wrap(name, 280, 10); const h = lines.length * 13 + 10;
    if (y - h < 140) { page = doc.addPage([595, 842]); y = 790; }
    if (idx % 2) page.drawRectangle({ x: M, y: y - h + 12, width: W - 2 * M, height: h, color: LIGHT });
    lines.forEach((l, i) => text(l, M + 10, y - i * 13, 10));
    const q = Number(it.quantity) || 1, p = Number(it.price) || 0; sub += p * q;
    right(String(q), cQ + 20, y, 10); right(brl(p), cU + 20, y, 10); right(brl(p * q), cT - 10, y, 10, bold);
    y -= h;
  });
  page.drawLine({ start: { x: M, y: y + 4 }, end: { x: W - M, y: y + 4 }, thickness: 1, color: LINE });
  y -= 18;

  // Totals
  const line = (k: string, v: string, b = false) => { text(k, cU - 70, y, 10, b ? bold : reg, b ? DARK : MUTED); right(v, cT - 10, y, 10, b ? bold : reg); y -= 16; };
  line('Subtotal', brl(sub));
  for (const a of adjustments) { const v = (Number(a.price) || 0) * (Number(a.quantity) || 1); line(a.id === 'freight' ? 'Frete' : a.name, v === 0 && a.id === 'freight' ? 'Grátis' : brl(v)); }
  y -= 12;
  page.drawRectangle({ x: cU - 80, y: y - 10, width: cT - cU + 80, height: 30, color: PINK });
  text('TOTAL', cU - 70, y, 12, bold, rgb(1, 1, 1)); right(brl(Number(o.total) || 0), cT - 10, y, 13, bold, rgb(1, 1, 1));

  // Footer
  page.drawLine({ start: { x: M, y: 80 }, end: { x: W - M, y: 80 }, thickness: 1, color: LINE });
  text('Obrigada pela sua compra!', M, 62, 11, bold, PINK);
  text('Sam Esthetic  ·  samestheticlash.shop  ·  WhatsApp (62) 99875-5213', M, 46, 9, reg, MUTED);
  right('Ref: ' + o.external_reference, W - M, 62, 7, reg, MUTED);
  return await doc.save();
}

// Internal only: called by payment confirmation with the service key; builds the PDF from the stored order.
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  if (req.headers.get('Authorization') !== `Bearer ${key}`) return json({ error: 'unauthorized' }, 401);
  try {
    const { external_reference: ref } = await req.json().catch(() => ({}));
    if (typeof ref !== 'string' || !/^order_[0-9a-f-]{36}$/.test(ref)) return json({ error: 'Pedido inválido' }, 400);
    const db = createClient(Deno.env.get('SUPABASE_URL')!, key);
    const { data: o } = await db.from('orders').select('*').eq('external_reference', ref).maybeSingle();
    if (!o) return json({ error: 'not found' }, 404);
    const bytes = await buildPdf(o);
    const file = `pedido_${o.id}.pdf`;
    const { error } = await db.storage.from('order-pdfs').upload(file, bytes, { contentType: 'application/pdf', upsert: true });
    if (error) throw error;
    const pdfUrl = db.storage.from('order-pdfs').getPublicUrl(file).data.publicUrl + `?v=${Date.now()}`;
    await db.from('orders').update({ pdf_url: pdfUrl }).eq('id', o.id);
    return json({ success: true, pdfUrl });
  } catch (e) {
    console.error('generate-order-pdf', e);
    return json({ error: 'Falha ao gerar PDF' }, 500);
  }
});
