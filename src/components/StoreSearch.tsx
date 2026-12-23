import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X, ArrowUpRight } from 'lucide-react';
import { searchCatalog } from '@/lib/productSearch';
import { vicyaSearch } from '@/lib/vicya';
import { formatBRL } from '@/lib/checkoutRules';
import type { Product } from '@/data/products';
import ResponsiveImage from './ResponsiveImage';

export function StoreSearch({ products }: { products: Product[] }) {
  const [text, setText] = useState('');
  const [active, setActive] = useState(false);
  const navigate = useNavigate();
  const { hits, approximate } = searchCatalog(products, text);
  const open = active && text.trim().length >= 2;
  const vicya = vicyaSearch(text);
  const path = '/catalogo?q=' + encodeURIComponent(text.trim());
  return <form role="search" className="relative mx-4 mt-3 z-30"
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setActive(false); }}
    onKeyDown={e => { if (e.key === 'Escape') setActive(false); }}
    onSubmit={e => { e.preventDefault(); navigate(vicya && !hits.length ? '/vicya' : text.trim() ? path : '/catalogo'); }}>
    <div className="flex items-center bg-card border border-primary/20 rounded-2xl h-12 pl-4 gap-3 focus-within:border-primary shadow-sm">
      <Search size={19} className="text-primary shrink-0" />
      <input type="search" aria-label="Pesquisar na loja" placeholder="Busque cílios, colas, pinças..." autoComplete="off"
        className="w-full min-w-0 text-base bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden"
        value={text} onChange={e => { setText(e.target.value); setActive(true); }} onFocus={() => setActive(true)} />
      {text && <button type="button" className="p-3" aria-label="Limpar busca" onClick={() => setText('')}><X size={17} /></button>}
      <button className="bg-primary text-white rounded-xl h-10 px-4 mr-1 font-semibold text-sm">Buscar</button>
    </div>
    {open && <div className="absolute top-full inset-x-0 mt-1 bg-card rounded-2xl shadow-elevated border p-2 max-h-[48vh] overflow-y-auto">
      {vicya && <Link to="/vicya" className="flex items-center gap-3 p-2 rounded-xl bg-[#f5eee6] text-[#382213]">
        <ResponsiveImage src="/vicya/box.webp" alt="" width={48} height={48} />
        <span className="flex-1 text-sm"><strong>Henna Vicya</strong><br/>Ver a linha profissional</span><ArrowUpRight size={17}/>
      </Link>}
      {approximate && <p className="text-xs p-2 text-muted-foreground">Resultados parecidos</p>}
      {hits.slice(0,4).map(p => <Link key={p.id} to={'/produto/' + p.slug}
        className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-secondary focus:bg-secondary">
        <ResponsiveImage src={p.image} alt="" width={44} height={44} sizes="44px" className="object-contain w-11 h-11" />
        <span className="flex-1 text-sm">{p.name}<strong className="block text-primary">{formatBRL(p.price)}</strong></span>
        <ArrowUpRight size={16} />
      </Link>)}
      {hits.length ? <Link className="block text-center text-sm py-3 text-primary font-bold" to={path}>Ver resultados ({hits.length})</Link>
        : !vicya && <p className="text-sm p-3">Nenhum resultado. Tente uma marca ou outro nome.</p>}
    </div>}
  </form>;
}
