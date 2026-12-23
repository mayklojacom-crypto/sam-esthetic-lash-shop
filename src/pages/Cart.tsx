import FreightProgress from '@/components/FreightProgress';
import ResponsiveImage from '@/components/ResponsiveImage';
import { useProducts } from '@/hooks/useProducts';
import { pairings } from '@/lib/productSearch';
import ProductCard from '@/components/ProductCard';
import { useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, ShieldCheck } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';
import SupportLink from '@/components/SupportLink';
import PolicyLinks from '@/components/PolicyLinks';
import { Button } from '@/components/ui/button';
import DeliveryConsultation from '@/components/DeliveryConsultation';
import CheckoutTotals from '@/components/CheckoutTotals';
import { useDelivery } from '@/contexts/DeliveryContext';
import { checkoutTotals, formatBRL } from '@/lib/checkoutRules';

const Cart = () => {
  const navigate = useNavigate();
  const { items, updateQuantity, removeItem, totalPrice } = useCart();
  const { delivery } = useDelivery();
  const { products } = useProducts();
  const suggestions = pairings(products, items.map(i => i.product));
  const cartTotal = checkoutTotals(totalPrice, 0, delivery?.quote?.price ?? null).total;
  const goCheckout = () => navigate('/checkout');

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background pb-24 md:pb-8">
        <Header />
        <div className="flex flex-col items-center justify-center px-4 pt-20 animate-fade-in">
          <div className="w-24 h-24 rounded-3xl bg-primary/10 flex items-center justify-center mb-5 animate-float">
            <ShoppingBag size={36} className="text-primary" />
          </div>
          <h2 className="text-xl font-extrabold text-foreground">Carrinho vazio</h2>
          <p className="text-sm text-muted-foreground mt-2 text-center max-w-[250px]">
            Que tal explorar nosso catálogo e adicionar alguns produtos?
          </p>
          <Button
            onClick={() => navigate('/catalogo')}
            className="mt-7 bg-primary text-primary-foreground px-8 py-3.5 rounded-2xl font-bold active:scale-[0.97] transition-all duration-200 shadow-md hover:shadow-lg hover:bg-primary/90 flex items-center gap-2.5 text-sm tracking-wide"
          >
            Ver Produtos <ArrowRight size={16} strokeWidth={2.5} />
          </Button>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-72 md:pb-8">
      <Header />

      <div className="max-w-3xl mx-auto">
        <div className="px-4 mt-5 animate-fade-in">
          <h1 className="text-2xl font-extrabold text-foreground">Meu Carrinho</h1>
          <p className="text-sm text-muted-foreground mt-1">{items.reduce((n, i) => n + i.quantity, 0)} unid.</p>
        </div>

        <div className="px-4 mt-4"><FreightProgress total={totalPrice} quoted={!!delivery?.quote?.quoteToken} /></div>
        <div className="px-4 mt-5 space-y-3">
          {items.map(({ product, quantity, selectedSize }, i) => {
            const cartKey = selectedSize ? `${product.id}__${selectedSize}` : product.id;
            return (
              <div
                key={cartKey}
                className="bg-card rounded-2xl border border-border/60 p-3.5 flex gap-3.5 shadow-card opacity-0 animate-fade-in-up"
                style={{ animationDelay: `${i * 0.08}s` }}
              >
                <ResponsiveImage sizes="85px" width={85} height={85}
                  src={product.image}
                  alt={product.name}
                  className="w-[85px] h-[85px] rounded-xl object-cover flex-shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <h3 className="text-[13px] font-semibold text-foreground line-clamp-2 leading-snug">{product.name}</h3>
                    {selectedSize && (
                      <span className="text-xs text-muted-foreground">Tamanho: {selectedSize}</span>
                    )}
                    <p className="text-base font-extrabold text-primary mt-1">{formatBRL(product.price)}</p>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-0.5 bg-secondary rounded-xl p-0.5 ring-1 ring-border/40">
                      <Button
                        aria-label={"Diminuir quantidade de " + product.name} variant="secondary" onClick={() => updateQuantity(cartKey, quantity - 1)}
                        className="w-10 h-10 rounded-lg flex items-center justify-center active:scale-90 transition-all hover:bg-muted"
                      >
                        <Minus size={13} strokeWidth={2.5} />
                      </Button>
                      <span className="text-sm font-bold w-6 text-center">{quantity}</span>
                      <Button
                        aria-label={"Aumentar quantidade de " + product.name} variant="secondary" disabled={quantity >= 100 || items.filter(i => i.product.id === product.id).reduce((n,i) => n + i.quantity, 0) >= (product.stock ?? 100)} onClick={() => updateQuantity(cartKey, quantity + 1)}
                        className="w-10 h-10 rounded-lg flex items-center justify-center active:scale-90 transition-all hover:bg-muted"
                      >
                        <Plus size={13} strokeWidth={2.5} />
                      </Button>
                    </div>
                    <Button
                      aria-label={"Remover " + product.name} variant="ghost" onClick={() => removeItem(cartKey)}
                      className="text-muted-foreground hover:text-destructive transition-colors p-2 rounded-full hover:bg-destructive/10"
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-4 mt-5">
          <DeliveryConsultation productsTotal={checkoutTotals(totalPrice).productsTotal} />
          <CheckoutTotals subtotal={totalPrice} freight={delivery?.price ?? null} estimate={delivery?.quote?.price ?? null} />
        </div>

        {!!suggestions.length && <section className="px-4 mt-4">
          <h2 className="text-lg font-bold mb-3">Compre junto</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {suggestions.map(p => <ProductCard product={p} key={p.id} />)}
          </div>
        </section>}
        {/* Footer - fixed on mobile */}
        <div className="fixed z-30 bottom-[68px] left-0 right-0 bg-card/95 backdrop-blur-2xl border-t border-border/30 p-4 space-y-2.5 md:hidden">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground font-medium">{cartTotal === null ? 'Produtos · frete pelo CEP' : 'Total com frete'}</span>
            <span className="text-2xl font-extrabold text-primary">{formatBRL(cartTotal ?? totalPrice)}</span>
          </div>
          <Button
            onClick={goCheckout}
            className="w-full bg-primary text-primary-foreground py-3.5 rounded-2xl font-bold active:scale-[0.98] transition-all shadow-md flex items-center justify-center gap-1.5 text-sm"
          >
            Continuar compra <ArrowRight size={15} strokeWidth={2.5} />
          </Button>
          <div className="text-center"><SupportLink source="carrinho" /></div>
        </div>

        {/* Desktop checkout footer */}
        <div className="hidden md:block px-4 mt-6">
          <div className="bg-card rounded-2xl border border-border/60 p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground font-medium">{cartTotal === null ? 'Produtos · frete pelo CEP' : 'Total com frete'}</span>
              <span className="text-2xl font-extrabold text-primary">{formatBRL(cartTotal ?? totalPrice)}</span>
            </div>
            <Button
              onClick={goCheckout}
              className="w-full bg-primary text-primary-foreground py-3.5 rounded-2xl font-bold active:scale-[0.98] transition-all shadow-md flex items-center justify-center gap-2 text-sm"
            >
              Continuar compra <ArrowRight size={15} strokeWidth={2.5} />
            </Button>
            <p className="text-xs text-center text-muted-foreground flex items-center justify-center gap-1.5 pt-1">
              <ShieldCheck size={13} className="text-primary" /> Pagamento seguro pela Stripe · Entrega em Goiânia e Aparecida de Goiânia
            </p>
            <div className="text-center"><SupportLink source="carrinho" /></div>
            <PolicyLinks />
          </div>
        </div>
        <div className="md:hidden px-4 mt-4"><PolicyLinks /></div>
      </div>

      <BottomNav />
    </div>
  );
};

export default Cart;
