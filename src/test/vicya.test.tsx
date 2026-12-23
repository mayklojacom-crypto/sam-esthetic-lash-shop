import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Vicya from '@/pages/Vicya';
import VicyaBanner from '@/components/VicyaBanner';
import VicyaBoxCard from '@/components/VicyaBoxCard';
import { StoreSearch } from '@/components/StoreSearch';
import { consultVicya, shades, vicyaProducts, vicyaSearch } from '@/lib/vicya';

vi.mock('@/contexts/CartContext', () => ({ useCart: () => ({totalItems:0}) }));
vi.mock('@/lib/analytics', () => ({ track: { whatsappContact: vi.fn() } }));
const renderVicya = (path = '/vicya') => render(<HelmetProvider><MemoryRouter initialEntries={[path]}>
  <Routes><Route path="/vicya/:item?" element={<Vicya />} /></Routes>
</MemoryRouter></HelmetProvider>);

describe('Vicya na Sam', () => {
  beforeEach(() => { vi.spyOn(window, 'scrollTo').mockImplementation(() => {}); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('abre o kit no endereço compartilhado e copia o link quando não há compartilhamento nativo', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', {configurable:true, value:{writeText}});
    try {
      renderVicya('/vicya/box?foto=1');
      const modal = within(screen.getByRole('dialog'));
      expect(modal.getByRole('heading')).toHaveTextContent('Professional Box Henna');
      expect(modal.getByRole('link').getAttribute('href')).toMatch(/^https:\/\/wa\.me\/556296437832\?text=/);
      fireEvent.click(modal.getByRole('button', {name:/Compartilhar Professional Box/}));
      expect(writeText).toHaveBeenCalledWith('https://samestheticlash.shop/vicya/box?foto=1');
      fireEvent.click(modal.getByRole('button', {name:'Fechar detalhes'}));
      expect(screen.queryByRole('dialog')).toBeNull();
    } finally {
      if (original) Object.defineProperty(navigator,'clipboard',original);
      else Reflect.deleteProperty(navigator,'clipboard');
    }
  });

  it('mostra o kit entre os destaques com preço sugerido e consulta pelo WhatsApp', () => {
    render(<MemoryRouter><VicyaBoxCard /></MemoryRouter>);
    const card = within(screen.getByRole('article'));
    expect(card.getByRole('link', { name: /Vicya · Professional Box Henna/ })).toHaveAttribute('href', '/vicya/box');
    expect(card.getByText('Preço sugerido')).toBeVisible();
    expect(card.getByText(/54,90/)).toBeVisible();
    expect(card.getByRole('link', { name: /Consultar estoque/ })).toHaveAttribute('href', consultVicya('Professional Box Henna'));
    expect(card.queryByText(/Adicionar/)).toBeNull();
  });

  it('abre a página pelo banner e pela busca, sem exigir itens cadastrados', () => {
    render(<MemoryRouter><VicyaBanner/><StoreSearch products={[]} /></MemoryRouter>);
    expect(screen.getByRole('link', {name:/Conheça a linha/})).toHaveAttribute('href','/vicya');
    fireEvent.change(screen.getByRole('searchbox'), {target:{value:'hena'}});
    expect(screen.getByRole('link', {name:/Ver a linha profissional/})).toHaveAttribute('href','/vicya');
    expect(screen.queryByText(/Nenhum resultado/)).toBeNull();
    expect(vicyaSearch('HENNA VICYA')).toBe(true);
    expect(vicyaSearch('pinça')).toBe(false);
  });

  it('exibe só os preços sugeridos e consulta estoque de cada produto sem finalizar um pedido', () => {
    renderVicya();
    expect(vicyaProducts.map(p => p.price)).toEqual([54.9,32.9,28.9,28.9]);
    const products = screen.getAllByRole('article');
    expect(products).toHaveLength(4);
    products.forEach((product,i) => {
      const {name, price} = vicyaProducts[i];
      expect(product.textContent).toContain(price.toFixed(2).replace('.',','));
      const link = within(product).getByRole('link');
      expect(link).toHaveAttribute('href',consultVicya(name));
      expect(new URL(link.getAttribute('href')!).searchParams.get('text')).toContain(name);
    });
    expect(screen.queryByText(/Adicionar ao carrinho/)).toBeNull();
  });

  it('inclui a tonalidade escolhida na consulta via WhatsApp', () => {
    renderVicya();
    fireEvent.click(screen.getByRole('button',{name:/detalhes de Henna unitária/}));
    const modal = within(screen.getByRole('dialog'));
    for (const tone of shades) {
      fireEvent.click(modal.getByRole('button',{name: tone.name}));
      expect(modal.getByRole('link')).toHaveAttribute('href',consultVicya('Henna unitária',tone.name));
      expect(modal.getByRole('img')).toHaveAttribute('alt',tone.name);
    }
  });

  it('distingue descanso da mistura e tempo de ação e só monta o vídeo ao abrir', () => {
    const { baseElement } = renderVicya();
    expect(screen.getByText(/6 a 8 gotas/)).toBeInTheDocument();
    expect(screen.getByText(/10 minutos antes/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:/15 min/}));
    expect(screen.getByText(/Pigmentação intensa/)).toBeInTheDocument();
    expect(baseElement.querySelector('video')).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:/Assistir a Da mistura/}));
    expect(baseElement.querySelector('video')).toHaveAttribute('controls');
    fireEvent.click(screen.getByRole('button',{name:/Fechar vídeo/}));
    expect(baseElement.querySelector('video')).toBeNull();
  });
});
