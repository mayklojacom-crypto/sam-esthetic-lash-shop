import { describe, expect, it, vi } from 'vitest';
import { playSaleSound, unseenSales } from '@/lib/saleAlerts';
import { posBalance, posSummary } from '@/lib/posRules';

describe('avisos de venda confirmada', () => {
  it('cada lançamento toca uma vez, incluindo mensagens repetidas no mesmo lote', () => {
    const seen = new Set<string>();
    const sale = { id: 'paid-sale', total: 43, source_order_id: 'paid-order' };
    expect(unseenSales([sale, sale], seen)).toEqual([sale]);
    expect(unseenSales([sale], seen)).toEqual([]);
    expect(unseenSales([{ id: 'next-sale', total: 10 }], seen)).toHaveLength(1);
  });
  it('som não toca se o navegador suspender o áudio', () => {
    const createOscillator = vi.fn();
    expect(playSaleSound({ state: 'suspended', createOscillator } as unknown as AudioContext)).toBe(false);
    expect(createOscillator).not.toHaveBeenCalled();
  });
  it('vendas online entram no total e no saldo sem serem classificadas como Pix ou dinheiro', () => {
    const sales = [{ total: 43, payment_method: 'stripe', cancelled: false }];
    expect(posSummary(sales)).toEqual({ total: 43, count: 1, byMethod: { stripe: 43 } });
    const balance = posBalance(sales, [{ amount: 3, payment_method: 'pix', cancelled: false }]);
    expect(balance.balance).toBe(40); expect(balance.byMethod.stripe).toBe(43); expect(balance.byMethod.pix).toBe(-3);
  });
});