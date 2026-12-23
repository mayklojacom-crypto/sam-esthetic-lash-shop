import { describe, expect, it } from 'vitest';
import { routeForCep } from '../../supabase/functions/local-route-freight/routes';
import { routePrice } from '../../supabase/functions/_shared/freight-quote';
import { calculateLocalFreight } from '../lib/checkoutRules';
import table from '../../supabase/functions/local-route-freight/cep.json';

describe('Frete por CEP', () => {
  it('aplica o mínimo à origem e a tarifa por quilômetro em Goiânia', () => {
    const origin = routeForCep('74963580')!;
    expect(origin.city).toBe('Aparecida de Goiânia');
    expect(origin.distanceMeters).toBe(0);
    expect(routePrice(origin.distanceMeters)).toBe(7);
    const distant = routeForCep('74805020')!;
    expect(distant.city).toBe('Goiânia');
    expect(distant.distanceMeters).toBeGreaterThan(15000);
    expect(routePrice(distant.distanceMeters)).toEqual(Math.round(distant.distanceMeters * .12) / 100);
  });
  it('não estima valor para CEPs ausentes, de outra região ou inválidos', () => {
    for (const cep of ['', '01001000', '00000000', '7496358', '74963580a', 'constructor'])
      expect(routeForCep(cep)).toBeNull();
  });
  it('confere todas as rotas e a paridade dos preços do servidor e da loja', () => {
    const ceps = Object.keys(table);
    expect(ceps.length).toBeGreaterThan(17000);
    expect(ceps.filter(cep => {
      const r = routeForCep(cep);
      return !r || routePrice(r.distanceMeters) !== calculateLocalFreight(r.distanceMeters / 1000);
    })).toEqual([]);
  });
});
