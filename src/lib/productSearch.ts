import type { Product } from '@/data/products';

export const normalizeSearch = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// One dropped, extra, swapped or mistyped letter. Never approximate model numbers.
function similar(a: string, b: string) {
  if (a.length < 4 || b.length < 4 || /\d/.test(a + b) || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  if (b.length > a.length) return b.slice(i + 1) === a.slice(i);
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i+1] && b[i] === a[i+1] && a.slice(i + 2) === b.slice(i + 2));
}

export function searchCatalog(products: Product[], input: string) {
  const query = normalizeSearch(input).replace(/(\d) mm\b/g, '$1mm');
  if (!query) return { hits: products, approximate: false };
  const terms = query.split(' ');
  const rows = products.map(product => {
    const name = normalizeSearch(product.name);
    const words = [name, ...(product.sizes || []).map(normalizeSearch)].join(' ').split(' ');
    const levels = terms.map(term => {
      if (words.includes(term)) return 0;
      if (/^[a-z]+\d+$/.test(term) && words.some((word, i) => word + words[i + 1] === term)) return 0;
      if (!/\d/.test(term) && words.some(w => w.includes(term))) return 1;
      if (words.some(w => similar(term, w))) return 2;
      return 3;
    });
    return { product, level: Math.max(...levels), start: name.startsWith(query) };
  }).filter(row => row.level < 3);
  const approximate = rows.length > 0 && rows.every(r => r.level === 2);
  const hits = rows.filter(r => approximate || r.level < 2)
    .sort((a,b) => Number(b.start) - Number(a.start) || a.level - b.level).map(r => r.product);
  return { hits, approximate };
}

export function pairings(all: Product[], cart: Product[]) {
  const selected = new Set(cart.map(p => p.id));
  const available = all.filter(p => !selected.has(p.id) && (p.stock ?? 0) > 0);
  const groups = cart.some(p => p.category === 'colas')
    ? [/primer/, /finalizador|bonder/, /anel.*cola/, /removedor/]
    : cart.some(p => p.category === 'cilios')
      ? [/^cola /, /^pinca /, /primer/, /fita/]
      : [/^cilios /, /^cola /, /primer/, /aplicador/];
  const result: Product[] = [];
  for (const pattern of groups) {
    const found = available.find(p => !result.includes(p) && pattern.test(normalizeSearch(p.name)));
    if (found) result.push(found);
  }
  return result.slice(0, 3);
}
