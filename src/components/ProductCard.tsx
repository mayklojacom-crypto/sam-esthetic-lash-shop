import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Minus, Plus, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import type { Product } from '@/data/products';
import { useCart } from '@/contexts/CartContext';
import { toggleProduct, useSavedProducts } from '@/hooks/useSavedProducts';
import { formatBRL } from '@/lib/checkoutRules';
import { track, toAnalyticsItem } from '@/lib/analytics';
import ResponsiveImage from './ResponsiveImage';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './ui/dialog';

export function FavoriteButton({ product }: { product: Product }) {
  const active = useSavedProducts().includes(product.id);
  return <button type="button" aria-label={(active ? 'Remover dos favoritos ' : 'Favoritar ') + product.name}
    aria-pressed={active} className="grid place-items-center w-10 h-10 rounded-full bg-white/95 text-primary hover:bg-secondary"
    onClick={() => {
      if (!toggleProduct(product.id)) toast.error('Não foi possível salvar neste navegador.');
      else toast.success(active ? 'Removido dos favoritos' : 'Salvo nos favoritos', {duration: 1300});
    }}>
    <Heart size={19} className={active ? 'text-accent fill-current' : ''} />
  </button>;
}

interface Props { product: Product; index?: number }

export default function ProductCard({ product, index = 0 }: Props) {
  const { addItem, items } = useCart();
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState('');
  const [qty, setQty] = useState(1);
  const available = product.stock ?? 100;
  const remaining = Math.min(100, available - items.filter(i => i.product.id === product.id)
    .reduce((n, item) => n + item.quantity, 0));
  const sizes = product.sizes || [];
  const discount = product.originalPrice && product.originalPrice > product.price
    ? Math.round(100 * (1 - product.price / product.originalPrice)) : 0;
  const path = '/produto/' + product.slug;
  const add = () => {
    if (remaining < qty || (sizes.length && !sizes.includes(size))) return;
    for (let i = 0; i < qty; i++) addItem(product, size || undefined);
    track.addToCart(toAnalyticsItem(product, qty, size || undefined));
    toast.success(qty + ' × ' + product.name + (size ? ' · ' + size : '') + ' no carrinho', {duration: 1800});
    setOpen(false);
    setQty(1);
    setSize('');
  };
  const action = 'mt-3 w-full min-h-11 px-1.5 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-[13px] font-semibold transition-colors flex items-center justify-center gap-1.5 disabled:bg-muted disabled:text-muted-foreground';
  return <article className="relative flex flex-col min-w-0 bg-card rounded-2xl border border-border/75 shadow-sm group hover:shadow-card transition-shadow">
    <Link to={path} className="p-2.5 pb-0 rounded-t-2xl">
      <div className="aspect-square rounded-xl bg-white overflow-hidden">
        <ResponsiveImage src={product.image} alt="" sizes="(min-width: 1024px) 225px, (min-width: 768px) 30vw, 50vw"
          width={400} height={400} className="w-full h-full object-contain motion-safe:transition-transform group-hover:scale-[1.04]" />
      </div>
      <h3 className="mt-2.5 text-[13px] sm:text-sm font-semibold leading-snug text-foreground line-clamp-3 break-words">{product.name}</h3>
    </Link>
    <div className="absolute right-1 top-1"><FavoriteButton product={product} /></div>
    {!!discount && available > 0 && <span className="absolute left-2 top-2 text-white bg-accent font-bold text-xs px-2 py-1 rounded-lg pointer-events-none">−{discount}%</span>}
    <div className="mt-auto p-2.5 pt-2">
      {!!discount && <del className="block text-xs text-muted-foreground">{formatBRL(product.originalPrice!)}</del>}
      <p className="text-[19px] font-extrabold text-primary tracking-tight">{formatBRL(product.price)}</p>
      {remaining <= 0 ? <button disabled className={action}>{available <= 0 ? 'Esgotado' : 'Limite no carrinho'}</button>
        : sizes.length ? <Dialog open={open} onOpenChange={v => { setOpen(v); if (!v) {setSize(''); setQty(1);} }}>
          <DialogTrigger className={action}>Escolher tamanho</DialogTrigger>
          <DialogContent className="w-[calc(100%-2rem)] rounded-3xl max-h-[85dvh] overflow-y-auto p-5 sm:p-6">
            <DialogTitle className="pr-7 text-lg leading-snug">{product.name}</DialogTitle>
            <div className="flex items-center gap-4">
              <ResponsiveImage src={product.image} alt="" width={84} height={84} sizes="84px" className="object-contain w-[84px] h-[84px]" />
              <div><p className="text-primary text-xl font-bold">{formatBRL(product.price)}</p>
                <Link to={path} className="text-sm underline underline-offset-4">Ver detalhes</Link></div>
            </div>
            <DialogDescription>Escolha o tamanho para adicionar ao carrinho.</DialogDescription>
            <div className="flex flex-wrap gap-2">
              {sizes.map(v => <button key={v} type="button" className="rounded-xl border text-sm font-semibold px-4 min-h-11 aria-pressed:bg-primary aria-pressed:text-white"
                aria-pressed={v === size} onClick={() => setSize(v)}>{v}</button>)}
            </div>
            <div className="flex justify-between items-center text-sm font-semibold">Quantidade
              <div className="flex items-center rounded-xl bg-secondary">
                <button aria-label="Diminuir quantidade" className="p-3.5 disabled:opacity-40" disabled={qty <= 1} onClick={() => setQty(qty-1)}><Minus size={16}/></button>
                <span className="min-w-7 text-center">{qty}</span>
                <button aria-label="Aumentar quantidade" className="p-3.5 disabled:opacity-40" disabled={qty >= remaining} onClick={() => setQty(qty+1)}><Plus size={16}/></button>
              </div>
            </div>
            <button className={action} disabled={!size || qty > remaining} onClick={add}>Adicionar · {formatBRL(qty * product.price)}</button>
          </DialogContent>
        </Dialog> : <button type="button" className={action} onClick={add}><ShoppingBag size={15}/>Adicionar</button>}
    </div>
  </article>;
}
