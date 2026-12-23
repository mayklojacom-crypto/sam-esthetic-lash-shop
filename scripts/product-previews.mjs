import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { loadEnv } from 'vite';

const site = 'https://samestheticlash.shop';
const snapshot = 'scripts/share-products.json';
const readJSON = async file => JSON.parse(await readFile(file, 'utf8'));
const slugOK = /^[a-z0-9][a-z0-9_-]{0,149}$/i;
const compact = text => String(text || '').replace(/\s+/g, ' ').trim().slice(0, 165);
const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const exists = file => access(file).then(() => true, () => false);

async function catalog(env) {
  const url = new URL('/rest/v1/products', env.VITE_SUPABASE_URL);
  url.search = 'active=eq.true&select=slug,name,description,image,images&order=slug.asc';
  const response = await fetch(url, {
    headers: { apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY },
    redirect: 'error', signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw Error('Catálogo HTTP ' + response.status);
  const products = await response.json();
  return products.filter(p => slugOK.test(p.slug) && p.name).map(p => ({
    slug: p.slug, name: compact(p.name), description: compact(p.description),
    image: p.images?.[0] || p.image,
  }));
}

async function source(image, env) {
  if (/^\/(products|vicya|brand)\/[\w.-]+\.(webp|png|jpe?g)$/i.test(image)) return readFile('public' + image);
  const url = new URL(image);
  if (url.origin !== new URL(env.VITE_SUPABASE_URL).origin ||
      !url.pathname.startsWith('/storage/v1/object/public/product-images/')) throw Error('Imagem fora do catálogo');
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw Error('Foto HTTP ' + response.status);
  return Buffer.from(await response.arrayBuffer());
}

// Public pictures only. Convert a copy for clients that do not decode WebP.
async function jpeg(image, file, env) {
  const input = await source(image, env);
  const data = await sharp(input, { limitInputPixels: 40000000 }).rotate()
    .resize(800, 800, { fit: 'contain', background: '#fff' })
    .flatten({ background: '#fff' }).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, data);
}

export function previewHTML(html, { path, name, description, image, type }) {
  const url = site + path;
  const title = name + ' | Sam Esthetic';
  const values = {
    description, 'og:type': type, 'og:title': name, 'og:description': description,
    'og:url': url, 'og:image': image, 'og:image:type': 'image/jpeg',
    'og:image:width': '800', 'og:image:height': '800', 'og:image:alt': name,
    'twitter:card': 'summary_large_image', 'twitter:title': name,
    'twitter:description': description, 'twitter:image': image, 'twitter:image:alt': name,
  };
  const tags = Object.entries(values).map(([key, value]) =>
    '<meta data-rh="true" ' + (key.startsWith('og:') ? 'property' : 'name') + '="' + key + '" content="' + escape(value) + '" />'
  ).join('\n    ');
  return html.replace(/<meta [^>]*data-rh="true"[^>]*>/g, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
    .replace(/<title[^>]*>.*?<\/title>/, () => '<title data-rh="true">' + escape(title) +
      '</title>\n    <link data-rh="true" rel="canonical" href="' + url + '" />\n    ' + tags);
}

// The stored snapshot lets the shop build even if the catalog API is temporarily unavailable.
export async function buildPreviews(outDir, mode, refresh = false) {
  const env = loadEnv(mode, process.cwd(), 'VITE_SUPABASE_');
  const previous = await exists(snapshot) ? await readJSON(snapshot) : [];
  let products;
  try {
    products = await catalog(env);
  } catch (error) {
    if (refresh || !previous.length) throw error;
    console.warn('Prévia a partir do catálogo salvo:', error.message);
    products = previous;
  }
  const line = await readJSON('src/data/vicya.json');
  const pages = [
    ...products.map(p => ({ ...p, path: '/produto/' + p.slug, type: 'product' })),
    { path: '/vicya', name: 'Henna Vicya', type: 'website', image: '/vicya/capa.webp',
      description: 'Conheça a linha profissional, os tons de henna e o guia de aplicação com a Sam Esthetic, representante oficial Vicya.' },
    ...line.map(p => ({ ...p, name: p.name + ' Vicya', type: 'product', path: '/vicya/' + p.id,
      image: '/vicya/' + (p.id === 'henna' ? 'medio' : p.id) + '.webp' })),
  ];
  const template = refresh ? '' : await readFile(join(outDir, 'index.html'), 'utf8');
  let failures = 0;
  const queue = pages.slice();
  async function worker() {
    while (queue.length) {
      const page = queue.shift();
      const relative = '/share' + page.path + '.jpg';
      const file = join(outDir, relative);
      const saved = previous.find(p => p.slug === page.slug);
      try {
        if (refresh || !saved || saved.image !== page.image || !await exists(file)) {
          await jpeg(page.image, file, env);
        }
        if (refresh) continue;
        const version = createHash('sha256').update(await readFile(file)).digest('hex').slice(0,10);
        const html = previewHTML(template, {
          ...page, image: site + relative + '?v=' + version,
          description: page.description || 'Confira ' + page.name + ' na Sam Esthetic.',
        });
        const target = join(outDir, page.path, 'index.html');
        await mkdir(dirname(target), {recursive:true});
        await writeFile(target, html);
      } catch (error) {
        failures++;
        console.warn('Prévia indisponível', page.path, error.message);
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  console.log('Prévias de compartilhamento:', pages.length - failures, '/', pages.length);
  if (failures && (refresh || failures === pages.length)) throw Error('Confira as imagens de compartilhamento');
  if (refresh) {
    await jpeg('/brand/sam-logo.webp', 'public/share/sam.jpg', env);
    await writeFile(snapshot, JSON.stringify(products, null, 2) + '\n');
  }
}
