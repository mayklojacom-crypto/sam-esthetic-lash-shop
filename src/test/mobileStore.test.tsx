import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CartProvider, useCart } from '@/contexts/CartContext';
import { searchCatalog, pairings } from '@/lib/productSearch';
import { checkoutTotals, freightProgress } from '@/lib/checkoutRules';
import { priceOrder } from '../../supabase/functions/_shared/payment-pricing';
import type { Product } from '@/data/products';
import ProductCard from '@/components/ProductCard';
import FreightProgress from '@/components/FreightProgress';

vi.mock('@/lib/analytics', () => ({ track: { addToCart: vi.fn() }, toAnalyticsItem: vi.fn() }));
const sample: Product = { id:'a', slug:'teste', name:'Cílios 6D', price:25, category:'cilios', sizes:['8mm','10mm'], image:'/x', description:'', stock:5 };
const items = [sample, {...sample, id:'b', name:'Pinça reta', category:'pincas', sizes:[]},
  {...sample, id:'c', name:'Cola rápida', category:'colas', sizes:[]},
  {...sample, id:'d', name:'Primer Cherry', category:'liquidos', sizes:[]}];

describe('regra de frete da Sam', () => {
  it.each([[270.01,0,7],[499.99,0,7],[500,0,7],[500.01,0,0],[550,10,7],[625,20,7],[626,20,0]])(
    'com R$%s e desconto de %s%% o site e o servidor concordam', (price, percent, freight) => {
      const product = { ...sample, price, active:true, stock:1, sizes:null };
      const server = priceOrder([{ id:'a', quantity:1 }], [product], 7, percent);
      const ui = checkoutTotals(price, percent/100, 7);
      expect(ui.freight).toBe(freight);
      expect(server.freight).toBe(freight);
      expect(server.total).toBe(ui.total);
      expect(server.items.at(-1)?.price).toBe(freight);
    });
  it('a meta inclui o primeiro centavo acima de R$ 500', () => {
    expect(freightProgress(500).missing).toBe(0.01);
    expect(freightProgress(235).missing).toBe(265.01);
    expect(freightProgress(500.01).missing).toBe(0);
    const { rerender } = render(<FreightProgress total={550} quoted={false} />);
    expect(screen.getByText(/Confirme seu CEP/)).toBeTruthy();
    rerender(<FreightProgress total={550} quoted />);
    expect(screen.getByText(/ganhou frete/)).toBeTruthy();
  });
});

describe('catálogo e tamanhos', () => {
  beforeEach(() => localStorage.clear());
  it.each(['cilios', ' CÍLIOS  ', 'ciliso', 'cilos', '6d cilios', '8 mm'])('reconhece %s', text => {
    expect(searchCatalog(items,text).hits).toEqual([sample]);
  });
  it('preserva medidas e modelos e aceita cedilha', () => {
    expect(searchCatalog(items,'pinca').hits).toEqual([items[1]]);
    expect(searchCatalog(items,'cilios 9mm').hits).toHaveLength(0);
    expect(searchCatalog(items,'5d').hits).toHaveLength(0);
    const models = [{ ...sample, name: 'Cola HS-16' }];
    expect(searchCatalog(models, 'HS16').hits).toEqual(models);
    expect(searchCatalog(models, 'HS1').hits).toHaveLength(0);
    expect(searchCatalog(items,'ciliso').approximate).toBe(true);
  });
  it('sugere complementos em estoque sem repetir o carrinho', () => {
    expect(pairings(items, [items[2]])).toEqual([items[3]]);
    expect(pairings(items, [items[2],items[3]])).toEqual([]);
    expect(pairings([{...items[3], stock:0}], [items[2]])).toEqual([]);
  });
  it('permite escolher tamanho e quantidade sem sair do catálogo', () => {
    function Cart() {
      const {items} = useCart();
      return <div>{items.map(x => x.quantity + 'x ' + x.selectedSize)}</div>;
    }
    render(<MemoryRouter><CartProvider><ProductCard product={sample}/><Cart /></CartProvider></MemoryRouter>);
    fireEvent.click(screen.getByLabelText('Favoritar Cílios 6D'));
    expect(screen.getByLabelText('Remover dos favoritos Cílios 6D').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByText('Escolher tamanho'));
    expect(screen.getByRole('button',{name:/Adicionar ·/}).hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByText('8mm'));
    fireEvent.click(screen.getByLabelText('Aumentar quantidade'));
    fireEvent.click(screen.getByRole('button',{name:/Adicionar ·/}));
    expect(screen.getByText('2x 8mm')).toBeTruthy();
  });
});
