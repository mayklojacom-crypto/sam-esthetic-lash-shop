import line from '@/data/vicya.json';
import { normalizeSearch } from './productSearch';

export const [vicyaBox] = line;

export const vicyaSearch = (q: string) =>
  /\b(vicya|vicy|vic|vicia|vikya|henna|hena|henn|sobrancelhas?)\b/.test(normalizeSearch(q));

export const consultVicya = (wholesale = false) => {
  const message = wholesale
    ? 'Olá, Sam! Quais são as condições para comprar o kit completo Professional Box Henna Vicya em quantidade?'
    : 'Olá, Sam! Vi o kit completo Professional Box Henna Vicya no site. Quais tons estão disponíveis?';
  return 'https://wa.me/556296437832?text=' + encodeURIComponent(message);
};
