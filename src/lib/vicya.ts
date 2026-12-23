import { normalizeSearch } from './productSearch';

export const shades = [
  { id: 'claro', name: 'Castanho claro', color: '#ac7953' },
  { id: 'medio', name: 'Castanho médio', color: '#825537' },
  { id: 'escuro', name: 'Castanho escuro', color: '#4a2e26' },
  { id: 'preto', name: 'Preto', color: '#201c1a' },
];

export const vicyaBox = {
  id: 'box', name: 'Professional Box Henna', price: 54.90, label: 'Kit profissional',
  description: 'Henna, fixador, removedor, copinho e pazinha reunidos em um só kit.',
};

export const vicyaProducts = [
  vicyaBox,
  { id: 'henna', name: 'Henna unitária', price: 32.90, label: '3 g · 4 tons',
    description: 'Escolha a tonalidade de henna para repor no seu estúdio.' },
  { id: 'removedor', name: 'Removedor', price: 28.90, label: '15 g',
    description: 'Para ajustar o contorno e retirar o excesso de henna durante o design.' },
  { id: 'fixador', name: 'Fixador', price: 28.90, label: '15 ml',
    description: 'Com conta-gotas para dosar a mistura de henna, uma gota por vez.' },
];

export const vicyaSearch = (q: string) =>
  /\b(vicya|vicy|vic|vicia|vikya|henna|hena|henn|sobrancelhas?)\b/.test(normalizeSearch(q));

export const consultVicya = (product?: string, shade?: string) => {
  const message = product
    ? 'Olá, Sam! Vi a linha Vicya no site. Vocês têm ' + product + (shade ? ' no tom ' + shade : '') + ' em estoque?'
    : 'Olá, Sam! Tenho interesse na linha Vicya para meu negócio. Quais produtos estão disponíveis e quais são as condições para compras em quantidade?';
  return 'https://wa.me/5562998755213?text=' + encodeURIComponent(message);
};
