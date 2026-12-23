import FreightProgress from '@/components/FreightProgress';
import ResponsiveImage from '@/components/ResponsiveImage';
import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, ShieldCheck, CreditCard, Loader2, Lock, MapPin, User, Phone, FileText, ChevronRight, Copy, Check, QrCode } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { track, toAnalyticsItem } from '@/lib/analytics';
import { useCart } from '@/contexts/CartContext';
import { supabase } from '@/integrations/supabase/client';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { z } from 'zod';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import DeliveryConsultation from '@/components/DeliveryConsultation';
import CheckoutTotals from '@/components/CheckoutTotals';
import SupportLink from '@/components/SupportLink';
import PolicyLinks from '@/components/PolicyLinks';
import { fetchRouteQuote } from '@/lib/routeQuote';
import { useDelivery } from '@/contexts/DeliveryContext';
import { canRequestPix, checkoutTotals, formatBRL } from '@/lib/checkoutRules';

const checkoutSchema = z.object({
  name: z.string().trim().min(2, 'Nome é obrigatório').max(100),
  cpf: z.string().trim().min(11, 'CPF inválido').max(14),
  email: z.string().trim().email('E-mail inválido'),
  phone: z.string().trim().min(10, 'Telefone inválido').max(20),
  cep: z.string().trim().min(8, 'CEP inválido').max(9),
  street: z.string().trim().min(2, 'Rua é obrigatória').max(200),
  number: z.string().trim().min(1, 'Número é obrigatório').max(10),
  complement: z.string().max(100).optional(),
  neighborhood: z.string().trim().min(2, 'Bairro é obrigatório').max(100),
  city: z.string().trim().min(2, 'Cidade é obrigatória').max(100),
  state: z.string().trim().min(2, 'Estado é obrigatório').max(2),
  notes: z.string().max(500).optional(),
});

const formatCPF = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
};

const formatPhone = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
};

const formatCEP = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
};

// Cupons agora vêm do banco (tabela public.coupons) — validados em tempo real

const preview = import.meta.env.DEV || import.meta.env.VITE_STORE_PREVIEW === '1';
const CUSTOMER_KEY = 'sam-customer-data';

const Checkout = () => {
  const navigate = useNavigate();
  const { items, totalPrice, clearCart } = useCart();
  const [form, setForm] = useState(() => {
    try {
      const saved = !preview && localStorage.getItem(CUSTOMER_KEY);
      if (saved) return JSON.parse(saved);
    } catch { /* ignore */ }
    return {
      name: '', cpf: '', email: '', phone: '',
      cep: '', street: '', number: '', complement: '',
      neighborhood: '', city: '', state: '', notes: ''
    };
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loadingMP, setLoadingMP] = useState(false);
  const loadingCEP = false;
  const { delivery, selectDelivery } = useDelivery();
  const [quoting, setQuoting] = useState(false);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [serverPricing, setServerPricing] = useState<{ subtotal: number; discount: number; freight: number; total: number } | null>(null);
  const [pixError, setPixError] = useState('');

  // Coupon state
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);

  // Pix payment state
  const [pixData, setPixData] = useState<{
    payment_id: number;
    qr_code_base64: string;
    qr_code: string;
    external_reference: string;
  } | null>(null);
  const [pixCopied, setPixCopied] = useState(false);
  const [pixStatus, setPixStatus] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollingStartRef = useRef<number>(0);

  // Persist customer data on every change
  useEffect(() => {
    try {
      if (!preview) localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ ...form, cpf: '', notes: '' }));
    } catch { /* ignore */ }
  }, [form]);

  const pixAvailable = canRequestPix(delivery, form.number);

  const netProducts = serverPricing ? serverPricing.subtotal - serverPricing.discount : checkoutTotals(totalPrice, appliedCoupon?.discount || 0).productsTotal;
  const displayTotal = serverPricing?.total ?? checkoutTotals(totalPrice, appliedCoupon?.discount || 0, delivery?.quote?.price ?? null).total;
  useEffect(() => { setServerPricing(null); setPixError(''); }, [items, appliedCoupon, delivery, form.number]);

  const analyticsItems = items.map(i => toAnalyticsItem(i.product, i.quantity, i.selectedSize));
  const location = useLocation();
  useEffect(() => { track.beginCheckout(analyticsItems, location.key); }, [location.key, items.length > 0]);
  const quoteToken = delivery?.quote?.quoteToken;
  useEffect(() => { if (quoteToken) track.addShippingInfo(analyticsItems, quoteToken); }, [quoteToken]);

  useEffect(() => {
    if (delivery) setForm(prev => ({ ...prev, ...delivery.address, number: delivery.address.number ?? delivery.quote?.number ?? prev.number }));
    else setStep(0);
  }, [delivery]);

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code || checkingCoupon || loadingMP) return;
    setCheckingCoupon(true);
    try {
    const { data, error } = await (supabase as any)
      .from('coupons')
      .select('code, discount_percent')
      .eq('code', code)
      .eq('active', true)
      .maybeSingle();
    if (error || !data) {
      toast.error('Cupom inválido ou expirado');
      return;
    }
    const discount = Number(data.discount_percent) / 100;
    setAppliedCoupon({ code: data.code, discount });
    toast.success(`Cupom ${data.code} aplicado! Você economizou ${(discount * 100).toFixed(0)}% 🎉`);
    setCouponInput('');
    } catch { toast.error('Tente aplicar o cupom de novo.'); } finally { setCheckingCoupon(false); }
  };


  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  // Start polling when pixData is set
  useEffect(() => {
    if (!pixData || pixStatus !== 'pending') return;

    pollingStartRef.current = Date.now();
    pollingRef.current = setInterval(async () => {
      // Stop after 30 minutes
      if (Date.now() - pollingStartRef.current > 30 * 60 * 1000) {
        if (pollingRef.current) clearInterval(pollingRef.current);
        toast.error('Tempo expirado. Gere um novo pagamento.');
        setPixData(null);
        return;
      }

      try {
        const { data, error } = await supabase.functions.invoke('check-payment-status', {
          body: { payment_id: pixData.payment_id },
        });

        if (error) return;

        if (data?.status === 'approved') {
          setPixStatus('approved');
          if (pollingRef.current) clearInterval(pollingRef.current);
          clearCart();
          toast.success('Pagamento aprovado! 🎉');
          navigate(`/obrigado?pedido=${pixData.external_reference}`);
        } else if (data?.status === 'rejected' || data?.status === 'cancelled') {
          setPixStatus('rejected');
          if (pollingRef.current) clearInterval(pollingRef.current);
          toast.error('Pagamento recusado. Tente novamente.');
          setPixData(null);
        }
      } catch {
        // ignore polling errors
      }
    }, 5000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [pixData, pixStatus, clearCart, navigate]);

  if (items.length === 0) {
    navigate('/carrinho');
    return null;
  }

  const validate = (fields?: string[]) => {
    const result = checkoutSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(e => {
        const key = e.path[0] as string;
        if (!fields || fields.includes(key)) {
          fieldErrors[key] = e.message;
        }
      });
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(prev => ({ ...prev, ...fieldErrors }));
        return null;
      }
    }
    if (fields) {
      const cleaned = { ...errors };
      fields.forEach(f => delete cleaned[f]);
      setErrors(cleaned);
    } else {
      setErrors({});
    }
    return result.success ? result.data : null;
  };

  const validateStep1 = () => {
    const fields = ['name', 'cpf', 'email', 'phone'];
    const result = checkoutSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(e => {
        const key = e.path[0] as string;
        if (fields.includes(key)) fieldErrors[key] = e.message;
      });
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        document.getElementById('checkout-' + Object.keys(fieldErrors)[0])?.focus();
        return false;
      }
    }
    setErrors({});
    return true;
  };

  const buildAddress = () => {
    const parts = [form.street, form.number];
    if (form.complement) parts.push(form.complement);
    parts.push(form.neighborhood, `${form.city} - ${form.state}`, `CEP: ${form.cep}`);
    return parts.join(', ');
  };

  const handlePixPayment = async () => {
    if (checkingCoupon) return;
    if (!delivery) {
      setStep(0);
      toast.error('Informe o CEP de entrega para continuar.');
      return;
    }
    const data = validate();
    if (!data) return;

    // Freight not calculated yet (or address number changed): ask the route calculator again.
    // The customer must see the new total before any charge, so we stop here after a successful quote.
    if (!pixAvailable || displayTotal === null) {
      setQuoting(true);
      setPixError('');
      const quote = await fetchRouteQuote(delivery.address.cep, data.number);
      setQuoting(false);
      if (quote?.quoteToken) {
        selectDelivery({ ...delivery, address: { ...delivery.address, number: data.number }, quote });
        toast.success(`Frete calculado: ${formatBRL(checkoutTotals(totalPrice, appliedCoupon?.discount || 0, quote.price).freight ?? quote.price)}. Confira o total e toque em Ir para o pagamento.`);
      } else {
        setPixError('Ainda não conseguimos calcular o frete deste endereço. Seus dados estão salvos: tente novamente em instantes. Nenhum valor foi cobrado.');
      }
      return;
    }

    if (preview) {
      setPixError('Prévia da loja. O pagamento está desativado e nenhum pedido foi criado.');
      return;
    }
    setLoadingMP(true);
    setPixError('');
    try {
      const mpItems = items.map(i => ({
        id: i.product.id,
        quantity: i.quantity,
        size: i.selectedSize || undefined,
      }));

      const { data: response, error } = await supabase.functions.invoke('create-stripe-checkout', {
        body: {
          items: mpItems,
          customer: {
            name: data.name,
            cpf: data.cpf,
            email: data.email,
            phone: data.phone,
            address: buildAddress(),
            notes: data.notes || '',
            complement: data.complement || '',
          },
          delivery: { cep: delivery.address.cep, number: data.number.trim(), quoteToken: delivery.quote?.quoteToken },
          couponCode: appliedCoupon?.code,
          expectedTotal: displayTotal,
          siteUrl: window.location.origin,
        },
      });

      if (error) {
        if (error instanceof FunctionsHttpError) {
          const detail = await error.context.json().catch(() => null);
          if (detail?.code === 'TOTAL_CHANGED' && detail.pricing) setServerPricing(detail.pricing);
          throw new Error(detail?.error || 'Não foi possível iniciar o pagamento. Tente novamente.');
        }
        throw error;
      }

      if (response?.url) {
        track.addPaymentInfo(analyticsItems, response.external_reference);
        window.location.href = response.url;
        return;
      }
      throw new Error('Não foi possível abrir o pagamento');
    } catch (err) {
      console.error('Pix payment error:', err);
      const message = err instanceof Error ? err.message : 'Erro ao gerar pagamento Pix. Tente novamente.';
      setPixError(message);
      toast.error(message);
    } finally {
      setLoadingMP(false);
    }
  };

  const handleCopyPix = () => {
    if (!pixData?.qr_code) return;
    navigator.clipboard.writeText(pixData.qr_code);
    setPixCopied(true);
    toast.success('Código Pix copiado!');
    setTimeout(() => setPixCopied(false), 3000);
  };

  const updateField = (field: string, value: string) => {
    let formatted = value;
    if (field === 'cpf') formatted = formatCPF(value);
    if (field === 'phone') formatted = formatPhone(value);
    if (field === 'cep') {
      formatted = formatCEP(value);

    }
    if (['cep', 'city', 'state'].includes(field)) return;
    setForm(prev => ({ ...prev, [field]: formatted }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const summary = (
    <div className="mt-4">
            <div className="bg-card rounded-2xl border border-border p-5 shadow-sm ">
              <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2">
                Resumo do pedido
              </h3>

              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {items.map(i => {
                  const key = i.selectedSize ? `${i.product.id}__${i.selectedSize}` : i.product.id;
                  return (
                    <div key={key} className="flex gap-3 items-center">
                      <ResponsiveImage sizes="48px" width={48} height={48} src={i.product.image} alt={i.product.name} className="w-12 h-12 rounded-lg object-cover flex-shrink-0 border border-border" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground line-clamp-1">{i.product.name}</p>
                        {i.selectedSize && <p className="text-[10px] text-muted-foreground">Tam: {i.selectedSize}</p>}
                        <p className="text-xs text-muted-foreground">Qtd: {i.quantity}</p>
                      </div>
                      <span className="text-sm font-bold text-foreground whitespace-nowrap">
                        {formatBRL(i.product.price * i.quantity)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Cupom */}
              <div className="border-t border-border mt-4 pt-4">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900 rounded-lg px-3 py-2">
                    <div>
                      <p className="text-xs font-bold text-green-700 dark:text-green-400">✓ {appliedCoupon.code}</p>
                      <p className="text-[10px] text-muted-foreground">{(appliedCoupon.discount * 100).toFixed(0)}% de desconto aplicado</p>
                    </div>
                    <Button
                      disabled={loadingMP} onClick={() => setAppliedCoupon(null)}
                      variant="ghost" className="text-xs text-destructive font-semibold hover:underline"
                    >
                      Remover
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      aria-label="Cupom de desconto" placeholder="Cupom de desconto"
                      value={couponInput}
                      onChange={e => setCouponInput(e.target.value.toUpperCase())}
                      onKeyDown={e => e.key === 'Enter' && applyCoupon()}
                      className="min-w-0 flex-1 bg-background rounded-lg px-3 py-2 text-base text-foreground border border-border outline-none focus:border-primary uppercase font-bold tracking-wider"
                    />
                    <Button
                      disabled={checkingCoupon || loadingMP || !couponInput.trim()} onClick={applyCoupon}
                      className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-xs font-bold hover:bg-primary/90 transition-all"
                    >
                      Aplicar
                    </Button>
                  </div>
                )}
              </div>

              <div className="mt-4"><FreightProgress total={netProducts} quoted={pixAvailable} /></div>
              <CheckoutTotals subtotal={serverPricing?.subtotal ?? totalPrice} discountRate={serverPricing ? (serverPricing.subtotal ? serverPricing.discount / serverPricing.subtotal : 0) : appliedCoupon?.discount || 0} freight={serverPricing?.freight ?? delivery?.price ?? null} estimate={delivery?.quote?.price ?? null} />

              {/* Trust badges */}
              <div className="mt-4 pt-4 border-t border-border space-y-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <ShieldCheck size={14} className="text-primary flex-shrink-0" />
                  <span className="text-[11px] font-medium">Pagamento processado pelo Stripe</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Lock size={14} className="text-primary flex-shrink-0" />
                  <span className="text-[11px] font-medium">Conexão segura (HTTPS)</span>
                </div>
                <PolicyLinks className="pt-2 !justify-start" />
              </div>
            </div>
          </div>
  );

  const renderInput = (field: string, label: string, placeholder: string, icon: React.ReactNode, type = 'text', className = '', disabled = false) => (
    <div className={className} key={field}>
      <label htmlFor={`checkout-${field}`} className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
        {label}
      </label>
      <div className="relative">
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60">
          {icon}
        </div>
        <input
          id={`checkout-${field}`}
          name={field}
          type={field === 'phone' ? 'tel' : type}
          autoComplete={({ name:'name', phone:'tel', email:'email', complement:'address-line2', street:'address-line1' } as Record<string,string>)[field] || 'off'}
          inputMode={field === 'cpf' ? 'numeric' : undefined}
          aria-invalid={!!errors[field]}
          aria-describedby={errors[field] ? 'error-' + field : undefined}
          placeholder={placeholder}
          value={form[field as keyof typeof form]}
          onChange={e => updateField(field, e.target.value)}
          disabled={disabled}
          className="w-full bg-background rounded-xl pl-11 pr-4 py-3 text-base text-foreground placeholder:text-muted-foreground/50 outline-none border border-border focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all duration-200 font-medium disabled:opacity-60"
        />
      </div>
      {errors[field] && (
        <p id={"error-" + field} role="alert" className="text-xs text-destructive mt-1 font-medium">{errors[field]}</p>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-8">
      <Header />

      <div className="max-w-2xl mx-auto px-4 mt-4">
        <Button variant="ghost" onClick={() => step === 2 ? setStep(1) : step === 1 ? setStep(0) : navigate('/carrinho')} className="flex items-center gap-1.5 text-sm text-muted-foreground mb-4 font-medium hover:text-foreground transition-colors">
          <ArrowLeft size={16} /> Voltar
        </Button>

        <ol className="flex gap-2 mb-4 text-sm font-semibold text-muted-foreground" aria-label="Etapas do checkout">
          {['Entrega', 'Dados', 'Pagamento'].map((label, index) =>
            <li className={'flex-1 text-center text-xs sm:text-sm border-b-2 pb-3 ' + (step >= index ? 'border-primary text-primary' : 'border-border')}
              key={label} aria-current={step === index ? 'step' : undefined}>
              <button disabled={index >= step} className="py-1" onClick={() => setStep(index as 0|1|2)}>{index + 1}. {label}</button>
            </li>)}
        </ol>
        <div className="min-w-0">
          {/* Left Column - Form */}
          <div className="space-y-5">
            <DeliveryConsultation productsTotal={netProducts} />
            {step === 0 && <>
              {summary}
              <Button className="w-full min-h-12" disabled={!delivery || checkingCoupon} onClick={() => { setStep(1); window.scrollTo(0,0); }}>Continuar com meus dados <ChevronRight /></Button>
            </>}
            {step === 1 && (
              <div className="bg-card rounded-2xl border border-border p-5 md:p-6 shadow-sm animate-fade-in">
                <h2 className="text-base font-bold text-foreground flex items-center gap-2 mb-5">
                  <User size={18} className="text-primary" />
                  Dados Pessoais
                </h2>

                <div className="space-y-4">
                  {renderInput('name', 'Nome completo', 'Seu nome completo', <User size={16} />)}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {renderInput('cpf', 'CPF', '000.000.000-00', <FileText size={16} />)}
                    {renderInput('phone', 'Telefone / WhatsApp', '(00) 00000-0000', <Phone size={16} />)}
                  </div>

                  {renderInput('email', 'E-mail', 'seu@email.com', <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>, 'email')}
                </div>

                <Button
                  onClick={() => {
                    if (validateStep1()) { setStep(2); window.scrollTo(0,0); }
                  }}
                  className="w-full mt-6 bg-primary text-primary-foreground py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary/90 transition-all text-sm"
                >
                  Continuar <ChevronRight size={16} />
                </Button>
              </div>
            )}

            {step === 2 && (
              <>
                {/* Personal data summary */}
                <div className="bg-card rounded-2xl border border-border p-4 shadow-sm animate-fade-in">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                        <User size={16} className="text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{form.name}</p>
                        <p className="text-xs text-muted-foreground">{form.email} • {form.phone}</p>
                      </div>
                    </div>
                    <Button variant="ghost" onClick={() => setStep(1)} className="text-xs text-primary font-semibold hover:underline">
                      Editar
                    </Button>
                  </div>
                </div>

                {/* Address Form */}
                <div className="bg-card rounded-2xl border border-border p-5 md:p-6 shadow-sm animate-fade-in">
                  <h2 className="text-base font-bold text-foreground flex items-center gap-2 mb-5">
                    <MapPin size={18} className="text-primary" />
                    Endereço de Entrega
                  </h2>

                  <div className="space-y-4">
                    {renderInput('complement', 'Complemento (opcional)', 'Apto, bloco...', <span className="text-xs">🏠</span>)}
                  </div>
                </div>

                {/* Notes */}
                <div className="bg-card rounded-2xl border border-border p-5 md:p-6 shadow-sm animate-fade-in">
                  <h2 className="text-base font-bold text-foreground flex items-center gap-2 mb-4">
                    📝 Observações
                  </h2>
                  <textarea
                    placeholder="Alguma observação sobre o pedido? (opcional)"
                    value={form.notes}
                    onChange={e => updateField('notes', e.target.value)}
                    rows={3}
                    className="w-full bg-background rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none border border-border focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all duration-200 resize-none font-medium"
                  />
                </div>

                {summary}
                {/* Payment Section */}
                <div className="bg-card rounded-2xl border border-border p-5 md:p-6 shadow-sm animate-fade-in">
                  <h2 className="text-base font-bold text-foreground flex items-center gap-2 mb-5">
                    <CreditCard size={18} className="text-primary" />
                    Forma de Pagamento
                  </h2>

                  {preview && <p className="p-3 rounded-xl mb-3 bg-secondary text-sm text-primary">Prévia sem cobrança. Nenhum pedido será criado.</p>}
                  {/* Pix QR Code Display */}
                  {pixData && pixStatus === 'pending' ? (
                    <div className="space-y-4">
                      <div className="bg-primary/5 border-2 border-primary/20 rounded-xl p-5 text-center">
                        <div className="flex items-center justify-center gap-2 mb-3">
                          <Loader2 size={16} className="animate-spin text-primary" />
                          <span className="text-sm font-semibold text-primary">Aguardando pagamento...</span>
                        </div>

                        <img
                          src={`data:image/png;base64,${pixData.qr_code_base64}`}
                          alt="QR Code Pix"
                          className="mx-auto w-48 h-48 rounded-lg border border-border"
                        />

                        <p className="text-xs text-muted-foreground mt-3 mb-2">
                          Escaneie o QR Code acima com seu app bancário
                        </p>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={pixData.qr_code}
                            readOnly
                            className="flex-1 bg-background rounded-lg px-3 py-2 text-xs text-foreground border border-border truncate font-mono"
                          />
                          <Button
                            onClick={handleCopyPix}
                            className="flex items-center gap-1.5 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-xs font-bold hover:bg-primary/90 transition-all whitespace-nowrap"
                          >
                            {pixCopied ? <Check size={14} /> : <Copy size={14} />}
                            {pixCopied ? 'Copiado!' : 'Copiar'}
                          </Button>
                        </div>

                        <p className="text-[10px] text-muted-foreground mt-3">
                          ⏱️ O pagamento será confirmado automaticamente. Não feche esta página.
                        </p>
                      </div>

                      <Button
                        onClick={() => {
                          if (pollingRef.current) clearInterval(pollingRef.current);
                          setPixData(null);
                          setPixStatus('pending');
                        }}
                        className="w-full text-sm text-muted-foreground font-medium hover:text-foreground transition-colors py-2"
                      >
                        ← Cancelar e escolher outro método
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <Button
                        onClick={handlePixPayment}
                        disabled={loadingMP || quoting || checkingCoupon}
                        className="w-full bg-primary text-primary-foreground py-3.5 rounded-xl font-bold flex items-center justify-center gap-2.5 hover:brightness-110 transition-all text-sm disabled:opacity-60"
                      >
                        {loadingMP || quoting ? <Loader2 size={18} className="animate-spin" /> : <QrCode size={18} />}
                        {loadingMP ? 'Abrindo pagamento...' : quoting ? 'Calculando frete...' : pixAvailable ? preview ? 'Simular pagamento' : `Ir para o pagamento${displayTotal !== null ? ` · ${formatBRL(displayTotal)}` : ''}` : 'Calcular frete e continuar'}
                      </Button>

                      <p className="text-[11px] text-muted-foreground text-center">
                        {pixAvailable ? 'Produtos e frete são conferidos antes do pagamento seguro pelo Stripe.' : 'Vamos calcular o frete deste endereço e mostrar o total antes do pagamento.'}
                      </p>
                      {pixError && <p role="alert" className="text-sm text-destructive">{pixError}</p>}

                      <div className="text-center pt-1"><SupportLink source="checkout" /></div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>


        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default Checkout;
