import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { searchCatalog } from '@/lib/productSearch';
import { vicyaSearch } from '@/lib/vicya';
import VicyaBanner from '@/components/VicyaBanner';
import { useSavedProducts } from '@/hooks/useSavedProducts';
import { Search, X, Heart } from 'lucide-react';
import { categories } from '@/data/products';
import { useProducts } from '@/hooks/useProducts';
import ProductCard from '@/components/ProductCard';
import CategoryFilter from '@/components/CategoryFilter';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';
import { Button } from '@/components/ui/button';
import { CatalogEmpty, CatalogError, ProductGridSkeleton } from '@/components/CatalogStatus';

const categoryMeta: Record<string, { title: string; description: string }> = {
  cilios: { title: 'Cílios Profissionais', description: 'Cílios volume russo, YY, clássico e mais para lash designers.' },
  colas: { title: 'Colas para Extensão', description: 'Colas profissionais de alta fixação para extensão de cílios.' },
  liquidos: { title: 'Líquidos e Primers', description: 'Primers, removedores e líquidos essenciais para lash design.' },
  ferramentas: { title: 'Ferramentas', description: 'Ferramentas profissionais para extensão de cílios e design.' },
  descartaveis: { title: 'Descartáveis', description: 'Microbrush, eye pads, fitas e descartáveis para procedimentos.' },
  pincas: { title: 'Pinças Profissionais', description: 'Pinças de precisão para extensão de cílios volume e clássico.' },
  sobrancelhas: { title: 'Sobrancelhas', description: 'Produtos para design de sobrancelhas e henna profissional.' },
  'lash-lift': { title: 'Lash Lift', description: 'Kits e produtos para lash lift e lash lamination.' },
  treino: { title: 'Material de Treino', description: 'Materiais para treino e prática de extensão de cílios.' },
};

const natalLash = ['cola-cherry-one-3g', 'cilios-4d-duplo', 'finalizador-cherry'];
const natalRank = (slug: string) => {
  const index = natalLash.indexOf(slug);
  return index < 0 ? natalLash.length : index;
};

const Catalog = () => {
  const { categoria } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialCat = categoria || searchParams.get('cat') || 'todos';
  const category = categories.some(c => c.id === initialCat) ? initialCat : 'todos';
  const favorites = searchParams.has('favoritos');
  const saved = useSavedProducts();
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [sort, setSort] = useState('relevance');
  const { products, status, reload } = useProducts();
  const [stockOnly, setStockOnly] = useState(false);
  const showVicya = !stockOnly && !favorites && (vicyaSearch(search) || (category === 'sobrancelhas' && !search.trim()));
  const choose = (id: string, fav = favorites) => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (fav) params.set('favoritos','1');
    navigate({pathname:id === 'todos' ? '/catalogo' : '/catalogo/' + id, search:params.toString()}, {replace:true});
  };
  useEffect(() => { setSearch(searchParams.get('q') || ''); }, [searchParams]);
  const reset = () => {
    setSearch(''); setSort('relevance'); setStockOnly(false);
    navigate('/catalogo',{replace:true});
  };

  // SEO meta
  useEffect(() => {
    const meta = category !== 'todos' ? categoryMeta[category] : null;
    const title = meta ? `${meta.title} | Sam Esthetic Lash` : 'Catálogo | Sam Esthetic Lash';
    const desc = meta ? meta.description : 'Catálogo completo de produtos profissionais para extensão de cílios e lash design.';
    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', desc);
  }, [category]);

  const matches = useMemo(() => searchCatalog(products.filter(p =>
    (category === 'todos' || p.category === category) && (!stockOnly || (p.stock ?? 0) > 0)
  ), search), [category, stockOnly, products, search]);
  const filtered = matches.hits.filter(p => !favorites || saved.includes(p.id));
  const fromNatal = searchParams.get('utm_campaign') === 'sam_natal_lash_2026'
    && category === 'todos' && !favorites && !search.trim() && sort === 'relevance';
  if (fromNatal) filtered.sort((a, b) => natalRank(a.slug) - natalRank(b.slug));
  if (sort === 'cheap') filtered.sort((a,b) => a.price - b.price);
  if (sort === 'high') filtered.sort((a,b) => b.price - a.price);
  if (sort === 'name') filtered.sort((a,b) => a.name.localeCompare(b.name, 'pt-BR'));

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-8">
      <Header />

      <div className="max-w-6xl mx-auto">
        {/* Category heading */}
        {category !== 'todos' && categoryMeta[category] && (
          <div className="px-4 mt-4">
            <h1 className="text-xl font-extrabold text-foreground">{categoryMeta[category].title}</h1>
            <p className="text-sm text-muted-foreground mt-1">{categoryMeta[category].description}</p>
          </div>
        )}

        {/* Search */}
        <div className="px-4 mt-4 animate-fade-in">
          <div className="flex items-center gap-3 bg-card rounded-2xl px-4 py-3.5 border border-border/60 shadow-card focus-within:shadow-elevated focus-within:border-primary/30 transition-all duration-300 md:max-w-md">
            <Search size={18} className="text-primary flex-shrink-0" />
            <input
              type="search" autoFocus={searchParams.has("buscar")} aria-label="Pesquisar produtos"
              placeholder="Buscar produtos..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="bg-transparent text-base text-foreground placeholder:text-muted-foreground outline-none w-full font-medium"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Limpar busca"
                className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Categories */}
        <div className="mt-5">
          <CategoryFilter selected={category} onSelect={id => choose(id)} available={products.map(p => p.category)} />
        </div>

        <div className="flex gap-2 flex-wrap px-4 pt-2">
          <button aria-pressed={favorites} onClick={() => choose(category,!favorites)}
            className="flex items-center gap-1.5 text-xs rounded-xl border bg-card font-medium px-3 min-h-10 aria-pressed:border-primary aria-pressed:text-primary">
            <Heart size={15} className={favorites ? 'fill-current' : ''}/> Favoritos ({saved.length})
          </button>
          <button aria-pressed={stockOnly} onClick={() => setStockOnly(v => !v)}
            className="text-xs rounded-xl border bg-card font-medium px-3 min-h-10 aria-pressed:border-primary aria-pressed:text-primary">
            {stockOnly ? '✓ ' : ''}Em estoque
          </button>
        </div>
        {/* Results */}
        {showVicya && <div className="mt-5"><VicyaBanner /></div>}
        <div className="px-4 mt-5">
          {status === 'loading' && <ProductGridSkeleton />}
          {status === 'error' && <CatalogError onRetry={reload} />}
          {status === 'ready' && (!showVicya || filtered.length > 0) && (
            <>
              <div className="flex justify-between gap-1 items-center mb-3">
                <p aria-live="polite" className="text-xs text-muted-foreground">{filtered.length} {filtered.length === 1 ? 'produto' : 'produtos'}</p>
                <select aria-label="Ordenar por" className="min-h-10 px-1 text-sm bg-transparent font-medium" value={sort} onChange={e=>setSort(e.target.value)}>
                  <option value="relevance">Relevância</option>
                  <option value="cheap">Menor preço</option>
                  <option value="high">Maior preço</option>
                  <option value="name">Nome A–Z</option>
                </select>
              </div>
              {matches.approximate && filtered.length > 0 && <p className="text-sm mb-3">Mostrando resultados parecidos com “{search}”.</p>}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4">
                {filtered.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>
              {filtered.length === 0 && (
                <CatalogEmpty
                  title={favorites && !saved.length ? 'Você ainda não tem favoritos' : products.length === 0 ? 'Nenhum produto disponível no momento' : 'Nenhum produto encontrado'}
                  hint={favorites && !saved.length ? 'Toque no coração para guardar os produtos neste aparelho.' : products.length === 0 ? 'Estamos atualizando o catálogo. Volte em breve.' : 'Tente outro termo ou veja todas as categorias.'}
                  action={products.length > 0 && (search || category !== 'todos' || favorites || stockOnly) ? (
                    <Button variant="outline" onClick={reset}>Ver todos os produtos</Button>
                  ) : undefined}
                />
              )}
            </>
          )}
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default Catalog;
