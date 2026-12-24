import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Catalog from '@/pages/Catalog';

const slugs = ['pinca', 'finalizador-cherry', 'cilios-4d-duplo', 'cola-cherry-one-3g'];
vi.mock('@/components/Header', () => ({default: () => null}));
vi.mock('@/components/BottomNav', () => ({default: () => null}));
vi.mock('@/components/CategoryFilter', () => ({default: () => null}));
vi.mock('@/components/ProductCard', () => ({
  default: ({product}: {product: {slug: string}}) => <article>{product.slug}</article>,
}));
vi.mock('@/hooks/useProducts', () => ({
  useProducts: () => ({status: 'ready', products: slugs.map((slug, i) => ({slug, id: slug, name: slug, price: i + 1}))}),
}));
const order = () => screen.getAllByRole('article').map(el => el.textContent);
it('prioriza os itens do anúncio de Natal e respeita a ordenação escolhida', () => {
  render(<MemoryRouter initialEntries={['/catalogo?utm_campaign=sam_natal_lash_2026']}><Catalog /></MemoryRouter>);
  expect(order()).toEqual(['cola-cherry-one-3g', 'cilios-4d-duplo', 'finalizador-cherry', 'pinca']);
  fireEvent.change(screen.getByLabelText('Ordenar por'), {target: {value:'cheap'}});
  expect(order()).toEqual(slugs);
});
it('mantém a ordem normal do catálogo sem o link de Natal', () => {
  render(<MemoryRouter initialEntries={['/catalogo']}><Catalog /></MemoryRouter>);
  expect(order()).toEqual(slugs);
});
