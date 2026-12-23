// Run after a build, or with --live to check the public HTML without JavaScript.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const live = process.argv.includes('--live');
const site = 'https://samestheticlash.shop';
const products = JSON.parse(await readFile('scripts/share-products.json', 'utf8'));
const line = JSON.parse(await readFile('src/data/vicya.json', 'utf8'));
const paths = [
  ...products.map(p => ['/produto/' + p.slug, p.name]),
  ...line.map(p => ['/vicya/' + p.id, p.name + ' Vicya']),
  ['/vicya','Henna Vicya'], ['/','Sam Esthetic'],
];
const errors = [];
const count = paths.length;

async function load(path, isImage) {
  if (!live) return readFile(join('dist', new URL(path, site).pathname, isImage ? '' : 'index.html'));
  const response = await fetch(site + path, {
    headers: { 'User-Agent': 'WhatsApp/2.24', Accept: isImage ? 'image/jpeg' : 'text/html' },
    signal: AbortSignal.timeout(18000),
  });
  assert.equal(response.status, 200);
  assert.ok(response.headers.get('content-type')?.startsWith(isImage ? 'image/jpeg' : 'text/html'));
  return Buffer.from(await response.arrayBuffer());
}

async function worker() {
  while (paths.length) {
    const [path, title] = paths.shift();
    try {
      const html = (await load(path, false)).toString();
      const tag = key => {
        const matches = html.match(new RegExp('<meta [^>]*(?:property|name)="' + key + '"[^>]*>', 'g'));
        assert.equal(matches?.length, 1, 'quantidade incorreta de ' + key);
        return matches[0].match(/content="([^"]*)"/)[1];
      };
      const name = tag('og:title').replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>');
      assert.ok(name.startsWith(title), 'título recebido: ' + name);
      assert.equal(tag('og:url').replace(/\/$/, ''), (site + path).replace(/\/$/, ''));
      assert.ok(tag('og:description'));
      assert.ok(html.includes('id="root"') && html.includes('/assets/index-'));
      const image = tag('og:image');
      assert.equal(tag('twitter:image'), image);
      const url = new URL(image);
      assert.equal(url.origin, site);
      assert.equal(url.pathname, '/share' + (path === '/' ? '/sam' : path) + '.jpg');
      const bytes = await load(url.pathname + url.search, true);
      const meta = await sharp(bytes).metadata();
      assert.equal(meta.format, 'jpeg');
      assert.equal(meta.width, +tag('og:image:width'));
      assert.equal(meta.height, +tag('og:image:height'));
      assert.ok(bytes.length < 300000);
    } catch (e) {
      errors.push([path, e.message.slice(0, 118)]);
    }
  }
}
await Promise.all(Array.from({length:4}, worker));
console.log(live ? 'Site' : 'Build', count - errors.length, '/', count, 'prévias válidas', errors.slice(0, 5));
if (errors.length) process.exitCode = 1;
