import { MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { track } from '@/lib/analytics';
import { formatBRL } from '@/lib/checkoutRules';
import { consultVicya, vicyaBox } from '@/lib/vicya';
import ResponsiveImage from './ResponsiveImage';

export default function VicyaBoxCard() {
  return (
    <article className="flex flex-col min-w-0 bg-card rounded-2xl border border-border/75 shadow-sm group hover:shadow-card transition-shadow">
      <Link to="/vicya#linha" className="p-2.5 pb-0 rounded-t-2xl">
        <div className="aspect-square overflow-hidden rounded-xl">
          <ResponsiveImage src="/vicya/capa-mobile.webp" alt="" width={900} height={600}
            className="w-full h-full object-cover motion-safe:transition-transform group-hover:scale-[1.04]" />
        </div>
        <h3 className="mt-2.5 text-[13px] sm:text-sm font-semibold leading-snug">Vicya · {vicyaBox.name}</h3>
      </Link>
      <div className="mt-auto p-2.5 pt-2">
        <p className="text-xs text-muted-foreground">Preço sugerido</p>
        <p className="text-[19px] font-extrabold text-primary tracking-tight">{formatBRL(vicyaBox.price)}</p>
        <a href={consultVicya(vicyaBox.name)} target="_blank" rel="noopener noreferrer"
          aria-label="Consultar estoque do kit Vicya pelo WhatsApp"
          onClick={() => track.whatsappContact('vicya', 'contact')}
          className="mt-3 flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-[13px] font-semibold transition-colors">
          <MessageCircle size={15} className="hidden min-[380px]:block" /> Consultar estoque
        </a>
      </div>
    </article>
  );
}
