import ResponsiveImage from '@/components/ResponsiveImage';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, Minus, Plus, Zap } from 'lucide-react';
import { ProductShare, ShareMeta } from '@/components/ProductShare';
import { pairings } from '@/lib/productSearch';
import { useState, useMemo, useEffect, useRef } from 'react';
import { useProducts, useProductBySlug } from '@/hooks/useProducts';
import { CatalogError } from '@/components/CatalogStatus';
import { useCart } from '@/contexts/CartContext';
import { toast } from 'sonner';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';
import ProductCard, { FavoriteButton } from '@/components/ProductCard';
import { Button } from '@/components/ui/button';
import { formatBRL } from '@/lib/checkoutRules';
import { track, toAnalyticsItem } from '@/lib/analytics';

import { useCountdown, pad } from '@/hooks/useCountdown';

const ProductDetail = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { addItem, items } = useCart();
  const sizeGroup = useRef<HTMLDivElement>(null);
  const [qty, setQty] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState('');
  

  const { product, loading, error: productError, reload: reloadProduct } = useProductBySlug(slug);
  const { products } = useProducts();
  const promoEndsAt = product?.promoActive ? product?.promoEndsAt : null;
  const promoCd = useCountdown(promoEndsAt || null);
  const isPromo = !!(promoEndsAt && promoCd && !promoCd.expired);
  const promoLabel = promoCd
    ? promoCd.d > 0
      ? `${promoCd.d}d ${pad(promoCd.h)}:${pad(promoCd.m)}`
      : `${pad(promoCd.h)}:${pad(promoCd.m)}:${pad(promoCd.s)}`
    : '';

  useEffect(() => {
    window.scrollTo(0, 0);
    setSelectedImage('');
    setSelectedSize(null);
    setQty(1);
  }, [slug]);

  useEffect(() => {
    if (!product) return;
    const measure = () => track.viewItem(toAnalyticsItem(product), `${product.id}:${location.key}`);
    measure();
    // Late consent: measure only this product view, once per navigation.
    window.addEventListener('sam-consent-change', measure);
    return () => window.removeEventListener('sam-consent-change', measure);
  }, [product?.id, location.key]);

  const suggested = useMemo(() => {
    if (!product) return [];
    const sameCategory = products.filter(p => p.id !== product.id && p.category === product.category);
    const others = products.filter(p => p.id !== product.id && p.category !== product.category);
    const shuffled = [...sameCategory.sort(() => Math.random() - 0.5), ...others.sort(() => Math.random() - 0.5)];
    return shuffled.slice(0, 8);
  }, [product, products]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background" role="status" aria-label="Carregando produto">
        <div className="max-w-5xl mx-auto px-4 pt-6 md:grid md:grid-cols-2 md:gap-8 space-y-4 md:space-y-0">
          <div className="aspect-square w-full rounded-2xl bg-muted animate-pulse" />
          <div className="space-y-3">
            <div className="h-6 w-3/4 rounded bg-muted animate-pulse" />
            <div className="h-10 w-1/3 rounded bg-muted animate-pulse" />
            <div className="h-12 w-full rounded-xl bg-muted animate-pulse" />
          </div>
        </div>
        <span className="sr-only">Carregando produto…</span>
      </div>
    );
  }

  if (productError) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 pb-20 animate-fade-in">
        <div className="w-full max-w-md"><CatalogError onRetry={reloadProduct} /></div>
        <BottomNav />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center pb-20 animate-fade-in">
        <p className="text-4xl mb-3">😕</p>
        <p className="text-muted-foreground font-medium">Produto não encontrado</p>
        <button onClick={() => navigate('/catalogo')} className="mt-4 text-primary font-semibold text-sm">
          ← Voltar ao catálogo
        </button>
        <BottomNav />
      </div>
    );
  }

  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : null;

  const outOfStock = (product.stock ?? 999) <= 0;
  const galleryImages = Array.from(new Set([...(product.images || []), product.image].filter(Boolean))).slice(0, 3);
  const activeImage = selectedImage || galleryImages[0] || product.image;

  const requiresSize = !!product.sizes?.length && !selectedSize;
  const checkSelection = () => {
    if (requiresSize) {
      sizeGroup.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      sizeGroup.current?.querySelector('button')?.focus({preventScroll:true});
      return false;
    }
    const inCart = items.filter(i => i.product.id === product.id).reduce((n, i) => n + i.quantity,0);
    if (inCart + qty > (product.stock ?? 100)) {
      toast.error('Quantidade maior que o estoque disponível. Confira seu carrinho.');
      return false;
    }
    return true;
  };
  const together = pairings(products, [product, ...items.map(i => i.product)]);
  const handleAdd = () => {
    if (outOfStock) {
      toast.error('Produto esgotado no momento 💔', { duration: 2000 });
      return;
    }
    if (!checkSelection()) return;
    for (let i = 0; i < qty; i++) addItem(product, selectedSize || undefined);
    track.addToCart(toAnalyticsItem(product, qty, selectedSize || undefined));
    toast.success(`${qty}x adicionado ao carrinho! 🛍️`, {
      duration: 1500,
      style: { background: 'hsl(272 60% 45%)', color: '#fff', border: 'none' },
    });
  };

  const handleBuyNow = () => {
    if (outOfStock) {
      toast.error('Produto esgotado no momento 💔', { duration: 2000 });
      return;
    }
    if (!checkSelection()) return;
    for (let i = 0; i < qty; i++) addItem(product, selectedSize || undefined);
    track.addToCart(toAnalyticsItem(product, qty, selectedSize || undefined));
    navigate('/checkout');
  };

  

  return (
    <div className="min-h-screen bg-background pb-44 md:pb-8">
      <ShareMeta path={'/produto/' + product.slug} name={product.name} description={product.description || ''} />
      <Header />

      <div className="max-w-5xl mx-auto">
        {/* Desktop: side by side. Mobile: stacked */}
        <div className="md:grid md:grid-cols-2 md:gap-8 md:px-4 md:mt-6">
          {/* Image */}
          <div className="relative animate-fade-in">
            <div className="aspect-square bg-card overflow-hidden md:rounded-3xl p-3">
              <ResponsiveImage key={activeImage} src={activeImage} alt={product.name} width={800} height={800} sizes="(min-width: 768px) 50vw, 100vw" priority className="w-full h-full object-contain" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent md:hidden" />
            <button
              onClick={() => navigate(-1)}
              className="absolute top-4 left-4 glass p-2.5 rounded-full shadow-elevated md:hidden"
            >
              <ArrowLeft size={20} />
            </button>
            <ProductShare name={product.name} path={'/produto/' + product.slug}
              className="absolute top-4 right-4 glass p-3 rounded-full shadow-elevated" />
            {discount && !outOfStock && (
              <span className="absolute bottom-6 left-4 md:top-4 md:left-4 md:bottom-auto gradient-accent text-white text-sm font-bold px-4 py-1.5 rounded-full shadow-md">
                -{discount}% OFF
              </span>
            )}
            {outOfStock && (
              <div className="absolute inset-0 flex items-center justify-center md:rounded-3xl bg-black/40 pointer-events-none">
                <span className="bg-white/95 text-foreground text-sm font-extrabold px-4 py-2 rounded-xl uppercase tracking-wider shadow-lg">
                  Esgotado
                </span>
              </div>
            )}
            {galleryImages.length > 1 && (
              <div className="absolute left-1/2 bottom-4 -translate-x-1/2 flex gap-2 rounded-lg bg-card/90 backdrop-blur-md p-1.5 shadow-elevated">
                {galleryImages.map((image, imageIndex) => (
                  <Button
                    key={image}
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Ver foto ${imageIndex + 1}`}
                    onClick={() => setSelectedImage(image)}
                    className={`h-12 w-12 overflow-hidden rounded-md border-2 p-0 ${activeImage === image ? 'border-primary' : 'border-transparent'}`}
                  >
                    <ResponsiveImage src={image} alt="" width={400} height={400} sizes="80px" className="h-full w-full object-contain" />
                  </Button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="px-4 -mt-4 relative z-10 animate-fade-in-up md:mt-0 md:px-0">
            {/* Desktop back button */}
            <button
              onClick={() => navigate(-1)}
              className="hidden md:flex items-center gap-1.5 text-sm text-muted-foreground mb-4 font-medium hover:text-foreground transition-colors"
            >
              <ArrowLeft size={16} /> Voltar
            </button>

            <div className="bg-card rounded-3xl border border-border/60 shadow-elevated p-5">
              <span className="text-[11px] font-bold text-primary uppercase tracking-widest">
                {product.category}
              </span>
              <h1 className="text-xl md:text-2xl font-extrabold text-foreground mt-1.5 leading-tight">{product.name}</h1>

              <div className="mt-4">
                {product.originalPrice && (
                  <span className="text-xs text-muted-foreground line-through">
                    {formatBRL(product.originalPrice)}
                  </span>
                )}
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-extrabold text-foreground leading-none tracking-tight">
                    {formatBRL(product.price)}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Entrega em Goiânia e Aparecida de Goiânia · frete calculado pelo CEP no carrinho.
                </p>
              </div>

              {/* Cronômetro de promoção */}
              <PromoCountdownBanner endsAt={product.promoActive ? product.promoEndsAt : null} />

              <div className="h-px bg-border/60 my-4" />

              <div className="flex items-center gap-1.5 mb-2 text-xs text-muted-foreground"><FavoriteButton product={product}/> Favoritos neste aparelho</div>
              {/* Size selector */}
              {product.sizes && product.sizes.length > 0 && (
                <div ref={sizeGroup} role="group" aria-label="Tamanhos">
                  <span className="text-sm font-semibold text-foreground">Tamanho</span>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {product.sizes.map(size => (
                      <button
                        key={size} aria-pressed={selectedSize === size}
                        onClick={() => setSelectedSize(size)}
                        className={`px-4 py-2.5 rounded-xl text-sm font-bold border-2 transition-all duration-200 ${
                          selectedSize === size
                            ? 'border-primary bg-primary text-primary-foreground shadow-md'
                            : 'border-border bg-secondary text-foreground hover:border-primary/50'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div className="flex items-center justify-between mt-6">
                <span className="text-sm font-semibold text-foreground">Quantidade</span>
                <div className="flex items-center gap-1 bg-secondary rounded-full p-1">
                  <button
                    onClick={() => setQty(q => Math.max(1, q - 1))}
                    className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-muted transition-all active:scale-90"
                  >
                    <Minus size={15} strokeWidth={2.5} />
                  </button>
                  <span className="text-sm font-bold w-8 text-center">{qty}</span>
                  <button
                    onClick={() => setQty(q => q + 1)}
                    className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-muted transition-all active:scale-90"
                  >
                    <Plus size={15} strokeWidth={2.5} />
                  </button>
                </div>
              </div>

              {/* Desktop buttons — logo abaixo da quantidade */}
              <div className="hidden md:grid grid-cols-[56px_1fr] gap-3 mt-6">
                <Button
                  type="button"
                  onClick={handleAdd}
                  disabled={outOfStock}
                  variant="secondary"
                  size="icon"
                  aria-label="Adicionar ao carrinho"
                  className="h-14 w-14 rounded-xl border border-primary/20 bg-primary/10 text-primary shadow-none active:scale-[0.96]"
                >
                  <ShoppingBag size={21} strokeWidth={2.5} />
                </Button>
                <Button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={outOfStock}
                  className={`h-14 w-full rounded-xl font-extrabold text-base uppercase shadow-elevated active:scale-[0.98] disabled:opacity-60 disabled:shadow-none ${
                    outOfStock
                      ? 'bg-muted-foreground'
                      : isPromo
                      ? 'gradient-accent text-accent-foreground'
                      : 'bg-accent text-accent-foreground hover:bg-accent/90'
                  }`}
                >
                  {outOfStock ? (
                    'Esgotado'
                  ) : (
                    <>
                      <Zap size={18} fill="currentColor" />
                      {requiresSize ? 'Escolher tamanho' : isPromo ? `🔥 Garantir Oferta · ${promoLabel}` : 'Pedir Agora'}
                    </>
                  )}
                </Button>
              </div>
              <p className="hidden md:flex items-center justify-center gap-1.5 text-xs text-muted-foreground mt-3">
                🔒 Compra 100% segura · 🛵 Entrega em Goiânia e Aparecida • Consulte frete e prazo

              </p>

              {/* Descrição — depois das opções de compra */}
              <div className="mt-6 pt-5 border-t border-border/60">
                <span className="text-sm font-semibold text-foreground">Descrição</span>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line mt-2">{product.description}</p>
              </div>
            </div>

          </div>
        </div>

        {together.length > 0 && <section className="px-4 mt-8">
          <h2 className="text-lg font-bold mb-3">Compre junto</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {together.map(p => <ProductCard key={p.id} product={p}/>)}
          </div>
        </section>}
        {/* Produtos Sugeridos */}
        {suggested.length > 0 && (
          <div className="px-4 mt-10">
            <h2 className="text-lg font-extrabold text-foreground mb-4">Você também pode gostar</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {suggested.filter(p => !together.includes(p)).map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Buttons */}
      <div className="fixed bottom-[68px] left-0 right-0 z-40 md:hidden bg-card/95 backdrop-blur-2xl border-t border-border shadow-elevated">
        <div className="grid grid-cols-[52px_1fr] gap-2.5 p-3">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            onClick={handleAdd}
            disabled={outOfStock}
            aria-label="Adicionar ao carrinho"
            className="h-14 w-[52px] rounded-xl border border-primary/20 bg-primary/10 text-primary shadow-none active:scale-[0.96]"
          >
            <ShoppingBag size={21} strokeWidth={2.5} />
          </Button>
          <Button
            type="button"
            onClick={handleBuyNow}
            disabled={outOfStock}
            className={`h-14 w-full rounded-xl font-extrabold text-[15px] uppercase shadow-elevated active:scale-[0.98] disabled:opacity-60 disabled:shadow-none ${
              outOfStock
                ? 'bg-muted-foreground'
                : isPromo
                ? 'gradient-accent text-accent-foreground'
                : 'bg-accent text-accent-foreground hover:bg-accent/90'
            }`}
          >
            {outOfStock ? (
              'Esgotado'
            ) : (
              <>
                <Zap size={18} fill="currentColor" />
                {requiresSize ? 'Escolher tamanho' : isPromo ? (
                  <span className="flex flex-col leading-tight items-center">
                    <span>🔥 Garantir Oferta</span>
                    <span className="text-[10px] font-mono opacity-90">{promoLabel}</span>
                  </span>
                ) : (
                  'Pedir Agora'
                )}
              </>
            )}
          </Button>
        </div>
      </div>


      <BottomNav />
    </div>
  );
};

const PromoCountdownBanner = ({ endsAt }: { endsAt: string | null | undefined }) => {
  const cd = useCountdown(endsAt || null);
  if (!endsAt || !cd || cd.expired) return null;
  const label =
    cd.d > 0
      ? `${cd.d}d ${pad(cd.h)}:${pad(cd.m)}:${pad(cd.s)}`
      : `${pad(cd.h)}:${pad(cd.m)}:${pad(cd.s)}`;
  return (
    <div className="mt-3 rounded-xl bg-gradient-to-r from-red-500 via-orange-500 to-red-500 bg-[length:200%_100%] animate-gradient-x text-white px-3 py-2.5 flex items-center justify-between shadow-md">
      <div className="flex items-center gap-2">
        <span className="text-lg animate-pulse">⚡</span>
        <span className="text-xs font-bold uppercase tracking-wider">Oferta termina em</span>
      </div>
      <span className="font-mono font-black text-base tracking-wider">{label}</span>
    </div>
  );
};

export default ProductDetail;

