import { beforeEach, describe, expect, it, vi } from 'vitest';

const status = vi.fn();
const track = vi.fn();
vi.mock('../lib/supabaseClient', () => ({
  supabase: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => status() }) }) }) },
}));
vi.mock('./funnel', () => ({ track: (...a: unknown[]) => track(...a) }));

const store = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  };
};
const is = (s: string | null) => ({ data: s ? { status: s } : null, error: null });

describe('pendingPayment', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', store());
    vi.stubGlobal('sessionStorage', store());
    status.mockReset();
    track.mockReset();
  });

  it('finds a payment that finished in the UPI app, once', async () => {
    const p = await import('./pendingPayment');
    p.rememberPayment('t1', 'addon_only_purchase', 49);
    status.mockResolvedValueOnce(is('pending')).mockResolvedValueOnce(is('success'));
    expect(await p.checkPendingPayment(0)).toEqual({ state: 'paid', payment: { plan: 'addon_only_purchase', amount: 49 } });
    expect(track).toHaveBeenCalledWith('payment_success', { plan: 'addon_only_purchase', amount: 49, recovered: true });
    expect(await p.checkPendingPayment(0)).toBeNull();
  });

  it('says "left" when it was never paid', async () => {
    const p = await import('./pendingPayment');
    p.rememberPayment('t1', 'x', 49);
    status.mockResolvedValue(is('pending'));
    expect((await p.checkPendingPayment(0))?.state).toBe('left');
  });

  it('never asks someone whose money was taken', async () => {
    const p = await import('./pendingPayment');
    p.rememberPayment('t1', 'x', 49);
    p.markCaptured('t1');
    status.mockResolvedValue(is('pending'));
    expect(await p.checkPendingPayment(0)).toBeNull();
    status.mockResolvedValue(is('success'));
    expect((await p.checkPendingPayment(0))?.state).toBe('paid');
  });

  it('stays quiet while another tab may still be paying, and for another account', async () => {
    const p = await import('./pendingPayment');
    p.rememberPayment('t1', 'x', 49);
    vi.stubGlobal('sessionStorage', store());
    expect(await p.checkPendingPayment(0)).toBeNull();
    expect(status).not.toHaveBeenCalled();
    p.rememberPayment('t2', 'x', 49);
    status.mockResolvedValue(is(null));
    expect(await p.checkPendingPayment(0)).toBeNull();
  });
});
