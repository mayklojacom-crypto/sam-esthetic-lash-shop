import { Truck } from 'lucide-react';
import { FREE_FREIGHT_ABOVE, formatBRL, freightProgress } from '@/lib/checkoutRules';

export default function FreightProgress({ total, quoted }: { total: number; quoted: boolean }) {
  const { missing, percent } = freightProgress(total);
  return <div className="rounded-2xl border border-primary/15 bg-primary/5 p-4" aria-live="polite">
    <div className="flex items-center gap-2 text-sm font-semibold text-primary">
      <Truck className="shrink-0" size={19} />
      {missing ? `Faltam ${formatBRL(missing)} para o frete grátis`
        : quoted ? 'Você ganhou frete grátis!' : 'Confirme seu CEP para ter frete grátis'}
    </div>
    <div className="h-2 rounded-full bg-primary/10 my-2.5 overflow-hidden" aria-hidden="true">
      <div className="h-full rounded-full bg-gradient-to-r from-primary to-accent motion-safe:transition-all" style={{width: percent + '%'}} />
    </div>
    <p className="text-xs text-muted-foreground">Em rotas atendidas, acima de {formatBRL(FREE_FREIGHT_ABOVE)} em produtos após descontos.</p>
  </div>;
}
