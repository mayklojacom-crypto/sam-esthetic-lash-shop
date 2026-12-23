import { FREE_FREIGHT_ABOVE } from '@/lib/checkoutRules';
import { useEffect, useState } from 'react';

// Apenas as 2 mensagens mais importantes, em rotação suave (crossfade)
const messages = [
  'Entrega em Goiânia e Aparecida de Goiânia',
  'Frete grátis acima de R$ ' + FREE_FREIGHT_ABOVE + ' após descontos',
];

const DeliveryTickerBar = () => {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const i = setInterval(() => setIdx(p => (p + 1) % messages.length), 5000);
    return () => clearInterval(i);
  }, []);

  return (
    <div className="bg-gradient-to-r from-accent via-primary to-accent text-primary-foreground px-4 py-1.5 overflow-hidden relative shadow-sm">
      <div className="max-w-6xl mx-auto flex items-center justify-center">
        {/* Altura fixa + mensagens empilhadas: nada de "pulo" na troca */}
        <div className="relative h-6 w-full flex items-center justify-center">
          {messages.map((msg, i) => (
            <p
              key={msg}
              aria-hidden={i !== idx}
              className={`absolute inset-0 flex items-center justify-center text-center text-[11px] sm:text-xs font-semibold leading-tight transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${
                i === idx ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {msg}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DeliveryTickerBar;
