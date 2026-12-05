import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SalesAlerts from '@/components/admin/SalesAlerts';

const mocks = vi.hoisted(() => ({ invoke: vi.fn(), logout: vi.fn(), success: vi.fn(), error: vi.fn(), sound: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: mocks.invoke } } }));
vi.mock('@/contexts/AdminAuthContext', () => ({ useAdminAuth: () => ({ token: 'isolated-test-session', logout: mocks.logout }) }));
vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));
vi.mock('@/lib/saleAlerts', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/saleAlerts')>(), playSaleSound: mocks.sound }));
const t0 = '2026-12-05T12:00:00.000Z';
const t1 = '2026-12-05T12:00:15.000Z';
const sale = { id: 'confirmed-sale', total: 43, source_order_id: 'confirmed-order' };
beforeEach(() => {
  vi.useFakeTimers(); vi.clearAllMocks();
  vi.stubGlobal('AudioContext', class { state = 'running'; resume = vi.fn().mockResolvedValue(undefined); close = vi.fn().mockResolvedValue(undefined); });
  mocks.sound.mockReturnValue(true);
  mocks.invoke.mockResolvedValue({ data: { sales: [], checkedAt: t0 } });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
async function mount(path = '/admin/caixa') {
  await act(async () => { render(<MemoryRouter initialEntries={[path]}><SalesAlerts /></MemoryRouter>); });
}
async function tick() { await act(async () => { await vi.advanceTimersByTimeAsync(15000); }); }

describe('aviso sonoro no painel — serviço simulado', () => {
  it('só toca com permissão, só para venda retornada e uma vez por venda', async () => {
    await mount(); expect(mocks.success).not.toHaveBeenCalled(); expect(mocks.sound).not.toHaveBeenCalled();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Ativar som' })); });
    expect(mocks.sound).toHaveBeenCalledTimes(1); // explicit sound test, not a sale
    mocks.invoke.mockResolvedValue({ data: { sales: [sale, sale], checkedAt: t1 } });
    const refresh = vi.fn(); window.addEventListener('pos-sales-updated', refresh);
    await tick();
    expect(mocks.invoke.mock.calls[1][1].body).toEqual({ since: t0 });
    expect(mocks.success).toHaveBeenCalledTimes(1); expect(mocks.sound).toHaveBeenCalledTimes(2); expect(refresh).toHaveBeenCalledTimes(1);
    await tick(); expect(mocks.success).toHaveBeenCalledTimes(1); expect(mocks.sound).toHaveBeenCalledTimes(2);
    window.removeEventListener('pos-sales-updated', refresh);
  });
  it('continua avisando visualmente quando o som está desligado', async () => {
    await mount(); mocks.invoke.mockResolvedValue({ data: { sales: [sale], checkedAt: t1 } });
    await tick(); expect(mocks.success).toHaveBeenCalledTimes(1); expect(mocks.sound).not.toHaveBeenCalled();
  });
  it('falha de conexão não avança o período, permitindo recuperar a venda na tentativa seguinte', async () => {
    await mount(); mocks.invoke.mockResolvedValueOnce({ error: new Error('offline') }); await tick();
    mocks.invoke.mockResolvedValueOnce({ data: { sales: [sale], checkedAt: t1 } }); await tick();
    expect(mocks.invoke.mock.calls[2][1].body).toEqual({ since: t0 }); expect(mocks.success).toHaveBeenCalledTimes(1);
  });
  it('acesso expirado interrompe avisos e encerra a sessão', async () => {
    await mount(); mocks.invoke.mockResolvedValue({ error: { context: { status: 401 } } }); await tick();
    expect(mocks.logout).toHaveBeenCalledTimes(1); await tick(); expect(mocks.invoke).toHaveBeenCalledTimes(2);
  });
  it('não consulta vendas fora do painel', async () => {
    await mount('/'); await tick(); expect(mocks.invoke).not.toHaveBeenCalled();
  });
});