import { isPublicHost } from '@/lib/analyticsIds';
import { openCookieSettings } from "@/lib/consent";
import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate, Link } from 'react-router-dom';
import { Truck, Leaf, ArrowRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import whatsappIcon from '@/assets/whatsapp-icon.png';
import HeroBannerCarousel from '@/components/HeroBannerCarousel';
import VicyaBanner from '@/components/VicyaBanner';
import { StoreSearch } from '@/components/StoreSearch';
import ResponsiveImage from '@/components/ResponsiveImage';
const samLogo = { url: '/brand/sam-logo.webp' };
import { categories } from '@/data/products';
import { useProducts } from '@/hooks/useProducts';
import PolicyLinks from '@/components/PolicyLinks';
import { CatalogEmpty, CatalogError, ProductGridSkeleton } from '@/components/CatalogStatus';
import ProductCard from '@/components/ProductCard';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';
import SuperOfferSection from '@/components/SuperOfferSection';
import FeaturedPromoStrip from '@/components/FeaturedPromoStrip';

// Stickers (só decorativos, só mobile)
import stHeart from '@/assets/stickers/heart.png';
import stBow from '@/assets/stickers/bow.png';
import stStar from '@/assets/stickers/star.png';
import stLash from '@/assets/stickers/lash.png';

const Index = () => {
  const navigate = useNavigate();
  const { products, status: productsStatus, reload: reloadProducts } = useProducts();
  const available = products.filter(p => (p.stock ?? 0) > 0);
  const featured = [...available.filter(p => p.featured), ...available.filter(p => !p.featured)].slice(0, 6);
  const [blogPosts, setBlogPosts] = useState<any[]>([]);

  useEffect(() => {
    if (!isPublicHost() || sessionStorage.getItem('visit_tracked')) return;
    sessionStorage.setItem('visit_tracked', '1');
    supabase.functions.invoke('track-visit').catch(() => {});
  }, []);

  useEffect(() => {
    supabase
      .from('blog_posts')
      .select('id, title, slug, excerpt, cover_image, published_at')
      .eq('status', 'published')
      .lte('published_at', new Date().toISOString())
      .order('published_at', { ascending: false })
      .limit(3)
      .then(({ data }) => setBlogPosts(data || []));
  }, []);

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-0">
      <Helmet>
        <title>Sam Esthetic — Materiais Premium para Lash Design e Nail Designer</title>
        <meta name="description" content="Materiais profissionais para Lash Design e Nail Designer em Goiânia e Aparecida de Goiânia. Cílios, colas, pinças e acessórios com entrega local — consulte frete e prazo." />
        <link rel="canonical" href="https://samestheticlash.shop/" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Sam Esthetic — Materiais Premium para Lash Design e Nail Designer" />
        <meta property="og:description" content="Cílios, colas, pinças e acessórios profissionais. Entrega local em Goiânia e Aparecida — consulte frete e prazo." />
        <meta property="og:url" content="https://samestheticlash.shop/" />
        <meta property="og:image" content="https://samestheticlash.shop/favicon.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Sam Esthetic — Materiais Premium para Lash Design" />
        <meta name="twitter:description" content="Materiais profissionais para Lash Design e Nail Designer. Entrega local em Goiânia e Aparecida de Goiânia — consulte frete e prazo." />
        <meta name="twitter:image" content="https://samestheticlash.shop/favicon.png" />
      </Helmet>
      <Header />


      <div className="max-w-6xl mx-auto">
        <h1 className="sr-only">Sam Esthetic · Produtos para profissionais de beleza</h1>
        <StoreSearch products={products} />
        <nav aria-label="Categorias de produtos" className="flex px-4 gap-3 sm:gap-5 py-4 overflow-x-auto scrollbar-hide md:justify-start">
          {categories.filter(cat => cat.id !== 'todos').map(cat => {
            const example = available.find(p => p.category === cat.id);
            if (!example) return null;
            return <Link key={cat.id} to={'/catalogo/' + cat.id} className="group shrink-0 text-center text-[12px] font-semibold flex flex-col items-center gap-1.5">
              <div className="w-[66px] h-[66px] rounded-full bg-gradient-to-br from-accent/60 to-primary/70 p-[1.5px] group-hover:from-primary group-hover:to-accent">
                <div className="bg-white p-2 rounded-full overflow-hidden">
                  <ResponsiveImage src={example.image} width={47} height={47} sizes="50px" alt="" className="w-[47px] h-[47px] object-contain mix-blend-multiply" />
                </div>
              </div>
              {cat.label}
            </Link>;
          })}
          <Link to="/catalogo" className="shrink-0 text-xs font-semibold flex flex-col gap-1.5 items-center">
            <span className="w-[66px] h-[66px] rounded-full grid place-items-center bg-secondary text-primary"><ArrowRight size={22} /></span>Ver tudo
          </Link>
        </nav>
        <VicyaBanner />
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start lg:mt-2">
          <section className="px-4 min-w-0">
            <div className="flex items-center justify-between mb-3 gap-2">
              <h2 className="text-[21px] sm:text-2xl tracking-tight font-bold text-foreground">Queridinhos <span className="font-hand text-primary text-3xl">da Sam</span></h2>
              <Link to="/catalogo" className="text-xs text-primary font-semibold shrink-0 py-2">Ver todos →</Link>
            </div>
            {productsStatus === 'loading' && <ProductGridSkeleton count={4} />}
            {productsStatus === 'error' && <CatalogError onRetry={reloadProducts} />}
            {productsStatus === 'ready' && featured.length === 0 && <CatalogEmpty title="Destaques em atualização" hint="Confira o catálogo." />}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3">
              {featured.map((p, i) => <div key={p.id} className={i >= 4 ? 'hidden sm:grid lg:hidden' : 'grid min-w-0'}>
                <ProductCard product={p} index={i} />
              </div>)}
            </div>
          </section>
          <div className="lg:order-first min-w-0 lg:sticky lg:top-24 lg:px-4"><HeroBannerCarousel /></div>
        </div>
        <SuperOfferSection products={products} />
        {/* Faixa promocional administrável */}
        <FeaturedPromoStrip />

        {/* Prateleiras por categoria */}
        {categories
          .filter(c => c.id !== 'todos' && c.id !== 'kits')
          .map((cat, catIdx) => {
            const items = products.filter(p => p.category === cat.id).slice(0, 8);
            if (items.length === 0) return null;
            const decor = [stStar, stLash, stHeart, stBow][catIdx % 4];
            const tilt = catIdx % 2 === 0 ? 'sticker-tilt-r' : 'sticker-tilt-l';
            return (
              <section key={cat.id} className="mt-8 px-4">
                <div className="flex items-center justify-between mb-4 gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <img src={decor} alt="" aria-hidden="true" className={`sticker ${tilt} w-10 h-10 md:w-12 md:h-12 shrink-0`} loading="lazy" />
                    <h2 className="font-hand text-3xl md:text-4xl text-primary leading-none truncate">{cat.label.toLowerCase()}</h2>
                  </div>
                  <button
                    onClick={() => navigate(`/catalogo?cat=${cat.id}`)}
                    className="text-xs text-primary font-bold uppercase tracking-wider hover:opacity-80 transition-opacity shrink-0"
                  >
                    Ver todos →
                  </button>
                </div>
                <div className="md:hidden flex gap-3 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4 snap-x snap-mandatory">
                  {items.map((p, i) => (
                    <div key={p.id} className="shrink-0 w-[46%] snap-start">
                      <ProductCard product={p} index={i} />
                    </div>
                  ))}
                </div>
                <div className="hidden md:grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4">
                  {items.map((p, i) => (
                    <ProductCard key={p.id} product={p} index={i} />
                  ))}
                </div>
              </section>
            );
          })}


        {/* Comunidade Lash */}
        <section className="mt-10 px-4 relative">

          <div className="rounded-3xl gradient-girly p-5 shadow-pink relative overflow-hidden">
            <img src={stStar} alt="" aria-hidden="true" className="sticker sticker-tilt-l absolute -top-3 -left-3 w-14 h-14" loading="lazy" />
            <img src={stHeart} alt="" aria-hidden="true" className="sticker sticker-tilt-r absolute -bottom-3 -right-3 w-14 h-14" loading="lazy" />
            <h3 className="font-hand text-3xl text-primary leading-none text-center mb-1">faz parte da nossa turma 💕</h3>
            <p className="text-center text-[12px] text-foreground/70 mb-4">bora ficar por dentro de tudo, linda?</p>
            <div className="grid grid-cols-3 gap-2">
              <a
                href="https://www.instagram.com/sam_estheticoficial"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white/70 backdrop-blur rounded-2xl p-3 flex flex-col items-center gap-1 active:scale-95 transition-transform"
              >
                <span className="text-2xl">📸</span>
                <span className="text-[10px] font-bold text-foreground text-center leading-tight">Insta<br/>@sam_esthetic</span>
              </a>
              <a
                href="https://wa.me/5562998755213?text=Oi!%20Quero%20entrar%20na%20lista%20VIP%20do%20WhatsApp%20💗"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white/70 backdrop-blur rounded-2xl p-3 flex flex-col items-center gap-1 active:scale-95 transition-transform"
              >
                <span className="text-2xl">💬</span>
                <span className="text-[10px] font-bold text-foreground text-center leading-tight">Lista VIP<br/>no zap</span>
              </a>
              <a
                href="https://www.instagram.com/sam_estheticoficial"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white/70 backdrop-blur rounded-2xl p-3 flex flex-col items-center gap-1 active:scale-95 transition-transform"
              >
                <span className="text-2xl">✨</span>
                <span className="text-[10px] font-bold text-foreground text-center leading-tight">Dicas de<br/>lash pro</span>
              </a>
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className="mt-8 px-4">
          <button
            onClick={() => navigate('/catalogo')}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-accent to-primary text-white font-extrabold text-sm uppercase tracking-wider shadow-lg hover:shadow-xl active:scale-[0.99] transition-all"
          >
            Vem ver o catálogo inteirinho →
          </button>
        </section>

        {/* Info Cards */}
        <section className="px-4 mt-7">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-card rounded-xl border border-border p-4 shadow-sm flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Truck size={20} className="text-primary" />
              </div>
              <div>
                <p className="text-sm font-bold text-foreground">⚡ Entrega local rápida 🛵</p>
                <p className="text-xs text-muted-foreground mt-0.5">Entrega em Goiânia e Aparecida • Consulte frete e prazo</p>
              </div>
            </div>
            <div className="bg-card rounded-xl border border-border p-4 shadow-sm flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <img src={whatsappIcon} alt="WhatsApp" className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-foreground">Chama no zap, amor</p>
                <p className="text-xs text-muted-foreground mt-0.5">(62) 99875-5213</p>
              </div>
            </div>
          </div>
        </section>

        {/* Do Blog */}
        {blogPosts.length > 0 && (
          <section className="mt-10 px-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-hand text-3xl md:text-4xl text-primary leading-none">do blog 💌</h2>
              <Link to="/blog" className="text-xs font-semibold text-primary hover:underline">ver todos →</Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {blogPosts.map(p => (
                <Link
                  key={p.id}
                  to={`/blog/${p.slug}`}
                  className="group bg-card rounded-2xl border border-border overflow-hidden shadow-sm hover:shadow-lg transition-all"
                >
                  {p.cover_image && (
                    <div className="aspect-[16/9] overflow-hidden bg-muted">
                      <img src={p.cover_image} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                    </div>
                  )}
                  <div className="p-3">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                      {new Date(p.published_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                    </p>
                    <h3 className="text-sm font-bold text-foreground mt-1 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                      {p.title}
                    </h3>
                    {p.excerpt && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{p.excerpt}</p>}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}


        {/* Footer */}
        <footer className="mt-10 mb-24 md:mb-0 px-4">
          <div className="border-t border-border pt-8 pb-6">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
              <div className="flex flex-col items-center md:items-start gap-3">
                <img src={samLogo.url} alt="Sam Esthetic" width={768} height={320} className="h-auto w-36" loading="lazy" />
                <p className="text-xs text-muted-foreground text-center md:text-left leading-relaxed max-w-[320px]">
                  Especialistas em materiais para Lash Design e Nail Designer. Entrega exclusiva em Goiânia e Aparecida de Goiânia, com prazo sujeito ao endereço e à disponibilidade.
                </p>
                <p className="font-hand text-xl text-primary">Boas festas, lash lover! ✨</p>
              </div>
              <div className="flex flex-col items-center md:items-end gap-4">
                <div className="flex items-center gap-4 text-muted-foreground">
                  <a href="https://wa.me/5562998755213" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
                    <img src={whatsappIcon} alt="WhatsApp" className="w-5 h-5" />
                  </a>
                  <a href="https://www.instagram.com/sam_estheticoficial" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                  </a>
                </div>
                <PolicyLinks className="md:!justify-end" />
                <button type="button" onClick={openCookieSettings} className="text-xs text-muted-foreground underline hover:text-primary">
                  Cookies
                </button>
                <div className="text-[10px] text-muted-foreground/60 uppercase tracking-widest">
                  © 2026 SAM ESTHETIC • TODOS OS DIREITOS RESERVADOS
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>

      <BottomNav />
    </div>
  );
};

export default Index;
