import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Volume2, VolumeX } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { supabase } from '@/integrations/supabase/client';
import { playSaleSound, unseenSales, type SaleAlert } from '@/lib/saleAlerts';

export default function SalesAlerts() {
  const { pathname } = useLocation();
  const { token, logout } = useAdminAuth();
  const active = !!token && pathname.startsWith('/admin') && pathname !== '/admin/login';
  const audio = useRef<AudioContext | null>(null);
  const enabledRef = useRef(false);
  const [enabled, setEnabled] = useState(false);
  const [connection, setConnection] = useState<'connecting' | 'ready' | 'error'>('connecting');

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let since: string | undefined;
    const seen = new Set<string>();
    setConnection('connecting');
    const check = async () => {
      try {
        const { data, error } = await supabase.functions.invoke('admin-pos?action=alerts', {
          headers: { Authorization: `Bearer ${token}` }, body: since ? { since } : {},
        });
        if (stopped) return;
        if (error) {
          if ((error.context as Response | undefined)?.status === 401) {
            toast.error('Sua sessão expirou. Entre novamente no painel.'); logout(); return;
          }
          throw error;
        }
        if (!data?.checkedAt || !Array.isArray(data.sales)) throw new Error('Avisos indisponíveis');
        const fresh = unseenSales(data.sales as SaleAlert[], seen);
        since = data.checkedAt;
        setConnection('ready');
        if (fresh.length) {
          fresh.forEach(sale => toast.success(`${sale.source_order_id ? 'Pedido online pago' : 'Venda no caixa'}: ${Number(sale.total).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`, { duration: 10000 }));
          if (enabledRef.current && audio.current && !playSaleSound(audio.current)) {
            enabledRef.current = false; setEnabled(false);
          }
          window.dispatchEvent(new Event('pos-sales-updated'));
        }
      } catch { if (!stopped) setConnection('error'); }
      if (!stopped) timer = setTimeout(check, 15000);
    };
    void check();
    return () => { stopped = true; clearTimeout(timer); };
  }, [active, token, logout]);

  useEffect(() => () => { void audio.current?.close(); }, []);

  const toggle = async () => {
    if (enabled) { enabledRef.current = false; setEnabled(false); return; }
    try {
      audio.current ??= new AudioContext();
      await audio.current.resume();
      if (!playSaleSound(audio.current)) throw new Error('Som bloqueado');
      enabledRef.current = true; setEnabled(true);
    } catch { toast.error('Não foi possível ativar o som neste navegador.'); }
  };

  if (!active) return null;
  return <div className="flex min-h-12 flex-wrap items-center justify-end gap-2 border-b border-border bg-background px-3 pl-16 py-2 md:pl-3">
    <span className="text-xs text-muted-foreground" role="status">{connection === 'error' ? 'Avisos sem conexão · tentando novamente' : connection === 'ready' ? 'Avisos de vendas ativos' : 'Conectando avisos…'}</span>
    <Button size="sm" variant={enabled ? 'secondary' : 'outline'} onClick={toggle} aria-pressed={enabled} title={enabled ? 'Silenciar aviso de venda' : 'Ativar e testar aviso sonoro de venda'}>
      {enabled ? <Volume2 size={16} /> : <VolumeX size={16} />}{enabled ? 'Som ligado' : 'Ativar som'}
    </Button>
  </div>;
}