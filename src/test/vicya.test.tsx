import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Vicya from '@/pages/Vicya';
import VicyaBanner from '@/components/VicyaBanner';
import VicyaBoxCard from '@/components/VicyaBoxCard';
import { StoreSearch } from '@/components/StoreSearch';
import { consultVicya, vicyaSearch } from '@/lib/vicya';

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
    expect(card.getByRole('link', { name: /Consultar tons/ })).toHaveAttribute('href', consultVicya());
    expect(card.queryByText(/Adicionar/)).toBeNull();
  });

  it('abre a página pelo banner e pela busca, sem exigir itens cadastrados', () => {
    render(<MemoryRouter><VicyaBanner/><StoreSearch products={[]} /></MemoryRouter>);
    expect(screen.getByRole('link', {name:/Conheça o kit/})).toHaveAttribute('href','/vicya');
    fireEvent.change(screen.getByRole('searchbox'), {target:{value:'hena'}});
    expect(screen.getByRole('link', {name:/Ver o kit completo/})).toHaveAttribute('href','/vicya');
    expect(screen.queryByText(/Nenhum resultado/)).toBeNull();
    expect(vicyaSearch('HENNA VICYA')).toBe(true);
    expect(vicyaSearch('pinça')).toBe(false);
  });

  it('oferece apenas o kit completo pelo preço sugerido, sem expor o saldo de estoque', () => {
    renderVicya();
    const kit = within(screen.getByRole('article'));
    expect(kit.getByRole('heading')).toHaveTextContent('Professional Box Henna');
    expect(kit.getByText('Preço sugerido')).toHaveTextContent('54,90');
    expect(kit.getByRole('link')).toHaveAttribute('href', consultVicya());
    expect(new URL(consultVicya()).searchParams.get('text')).toContain('Professional Box Henna Vicya');
    expect(screen.queryByText(/unitária|32,90|28,90|15 (kits|unidades|em estoque)/i)).toBeNull();
    expect(screen.queryByText(/Adicionar ao carrinho/)).toBeNull();
    fireEvent.click(kit.getByRole('button',{name:/Ver detalhes/}));
    expect(within(screen.getByRole('dialog')).getByText('Preço sugerido')).toHaveTextContent('54,90');
  });

  it.each(['henna', 'removedor', 'fixador'])('direciona o antigo link de %s ao kit completo', item => {
    renderVicya('/vicya/' + item + '?utm_source=meta');
    const modal = within(screen.getByRole('dialog'));
    expect(modal.getByRole('heading')).toHaveTextContent('Professional Box Henna');
    expect(modal.getByRole('link')).toHaveAttribute('href', consultVicya());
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
