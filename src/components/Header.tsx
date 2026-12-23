import { useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, Menu, X, Search, Heart } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import WhatsAppLeadModal from './WhatsAppLeadModal';
import { useState } from 'react';
const samLogo = { url: '/brand/sam-logo.webp' };

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { totalItems } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [contact,setContact] = useState(false);
  const navLinks = [
    { path: '/', label: 'Início' },
    { path: '/catalogo', label: 'Catálogo' },
    { path: '/vicya', label: 'Vicya' },
    { path: '/catalogo?favoritos=1', label: 'Favoritos' },
    { path: '/meu-pedido', label: 'Meu Pedido' },
    { path: '/blog', label: 'Dicas' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-2xl border-b border-border/40 shadow-sm">
      <div className="flex items-center justify-between h-16 md:h-[72px] px-4 max-w-6xl mx-auto">
        {/* Mobile: hamburger left */}
        <button
          aria-label="Menu" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-secondary transition-colors md:hidden"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        {/* Desktop: logo LEFT */}
        <button onClick={() => navigate('/')} className="hidden md:flex items-center gap-3 hover:opacity-90 transition-opacity">
          <img src={samLogo.url} alt="Sam Esthetic" width={768} height={320} className="h-auto w-40" />
        </button>

        {/* Mobile: logo CENTER */}
        <button onClick={() => navigate('/')} className="flex items-center absolute left-1/2 -translate-x-1/2 md:hidden">
          <img src={samLogo.url} alt="Sam Esthetic" width={768} height={320} className="h-auto w-24 min-[380px]:w-28" />
        </button>

        {/* Desktop nav links (center) */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.filter(n => !n.path.includes('favoritos')).map(({ path, label }) => (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={`px-2 lg:px-5 py-2 rounded-full text-sm whitespace-nowrap font-medium transition-all duration-200 ${
                isActive(path)
                  ? 'bg-primary text-primary-foreground font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Search + Cart (right) */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => { if(location.pathname.startsWith('/catalogo') || location.pathname === '/') { const field=document.querySelector<HTMLInputElement>('input[type=search]'); if(field) { field.focus(); field.scrollIntoView({block:'center'}); return; } } navigate('/catalogo?buscar=1'); }}
            aria-label="Buscar produtos"
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-secondary transition-colors"
          >
            <Search size={20} className="text-foreground" />
          </button>
          <button aria-label="Meus favoritos" onClick={() => navigate('/catalogo?favoritos=1')} className="hidden min-[400px]:flex w-10 h-10 items-center justify-center text-primary"><Heart size={20}/></button>
          <button aria-label={'Carrinho, ' + totalItems + ' itens'}
            onClick={() => navigate('/carrinho')}
            className="relative w-10 h-10 flex items-center justify-center rounded-full hover:bg-secondary transition-colors"
          >
            <ShoppingBag size={20} className="text-foreground" />
            {totalItems > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-primary text-primary-foreground text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center animate-scale-in">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile dropdown menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border/30 bg-card/95 backdrop-blur-2xl animate-fade-in">
          <div className="px-4 py-3 space-y-1">
            {navLinks.map(({ path, label }) => (
              <button
                key={path}
                onClick={() => { navigate(path); setMobileMenuOpen(false); }}
                className={`block w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive(path)
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                }`}
              >
                {label}
              </button>
            ))}
            <button className="block px-5 py-3 font-medium text-sm" onClick={() => { setMobileMenuOpen(false); setContact(true); }}>Falar com a Sam no WhatsApp</button>
          </div>
        </div>
      )}
      {contact && <WhatsAppLeadModal open={contact} onOpenChange={setContact} mode="contact" />}
    </header>
  );
};

export default Header;
