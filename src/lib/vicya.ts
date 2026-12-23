import line from '@/data/vicya.json';
import { normalizeSearch } from './productSearch';

export const shades = [
  { id: 'claro', name: 'Castanho claro', color: '#ac7953' },
  { id: 'medio', name: 'Castanho médio', color: '#825537' },
  { id: 'escuro', name: 'Castanho escuro', color: '#4a2e26' },
  { id: 'preto', name: 'Preto', color: '#201c1a' },
];

export const vicyaProducts = line;
export const vicyaBox = line.find(p => p.id === 'box')!;

export const vicyaSearch = (q: string) =>
  /\b(vicya|vicy|vic|vicia|vikya|henna|hena|henn|sobrancelhas?)\b/.test(normalizeSearch(q));

export const consultVicya = (product?: string, shade?: string) => {
  const message = product
    ? 'Olá, Sam! Vi a linha Vicya no site. Vocês têm ' + product + (shade ? ' no tom ' + shade : '') + ' em estoque?'
    : 'Olá, Sam! Tenho interesse na linha Vicya para meu negócio. Quais produtos estão disponíveis e quais são as condições para compras em quantidade?';
  return 'https://wa.me/5562998755213?text=' + encodeURIComponent(message);
};
