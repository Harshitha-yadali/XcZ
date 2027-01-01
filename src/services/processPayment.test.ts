import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const fetchFn = vi.fn();
const track = vi.fn();
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { phone: '+91-98765 43210' } }) }) }) }),
  },
}));
vi.mock('./funnel', () => ({ track: (...a: unknown[]) => track(...a) }));
vi.mock('../config/env', () => ({
  fetchWithSupabaseFallback: (...a: unknown[]) => fetchFn(...a),
  getSupabaseEdgeFunctionUrl: (n: string) => n,
}));
const pending = vi.hoisted(() => ({ announceLeft: vi.fn(), forgetPayment: vi.fn(), markCaptured: vi.fn(), rememberPayment: vi.fn() }));
vi.mock('./pendingPayment', () => pending);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let opened: any;
const on: Record<string, (r: unknown) => void> = {};
const json = (body: unknown, ok = true) => ({ ok, json: async () => body, statusText: '' });

const pay = async () => {
  const { paymentService } = await import('./paymentService');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (paymentService as any).getVerifiedAccessToken = async () => 'token';
  const result = paymentService.processPayment(
    { planId: 'addon_only_purchase', amount: 4900, currency: 'INR' }, 'a@example.com', 'A', 'token', undefined, 0, 4900, { jd_optimization_smart: 1 });
  await vi.waitFor(() => expect(opened).toBeTruthy());
  return result;
};

describe('processPayment', () => {
  // Load it first: on a busy machine the import alone can outlast waitFor's one second.
  beforeAll(async () => { await import('./paymentService'); }, 30_000);

  beforeEach(() => {
    vi.clearAllMocks();
    opened = null;
    fetchFn.mockImplementation(async (url: string) =>
      url === 'create-order' ? json({ orderId: 'o', amount: 4900, keyId: 'k', currency: 'INR', transactionId: 't1' }) : json({ success: true }));
    vi.stubGlobal('window', {
      Razorpay: class {
        constructor(private o: unknown) {}
        on(e: string, f: (r: unknown) => void) { on[e] = f; }
        open() { opened = this.o; }
      },
    });
  });

  const start = () => pay().then((r) => r);

  it('names the product, fills in the mobile number, and treats closing as leaving', async () => {
    const done = start();
    await vi.waitFor(() => expect(opened).toBeTruthy());
    expect(opened.description).toBe('Smart Optimize');
    expect(opened.prefill.contact).toBe('+919876543210');
    expect(pending.rememberPayment).toHaveBeenCalledWith('t1', 'addon_only_purchase', 49);
    opened.modal.ondismiss();
    expect(await done).toMatchObject({ success: false, cancelled: true });
    expect(pending.announceLeft).toHaveBeenCalledWith({ plan: 'addon_only_purchase', amount: 49 });
    // A late UPI payment still needs the order to be pending, so closing must not cancel it.
    expect(fetchFn.mock.calls.map((c) => c[0])).toEqual(['create-order']);
  });

  it('only passes real Indian mobile numbers', async () => {
    const { razorpayContact } = await import('./paymentService');
    expect(['9876543210', '+91 98765 43210', '09876543210', '9198765432'].map(razorpayContact))
      .toEqual(['+919876543210', '+919876543210', '+919876543210', '+919198765432']);
    expect(['', null, '12345', '5876543210', '+1 415 555 0100'].map(razorpayContact)).toEqual(['', '', '', '', '']);
  });

  it('verifies a paid order and never asks why they left', async () => {
    const done = start();
    await vi.waitFor(() => expect(opened).toBeTruthy());
    on['payment.failed']({ error: { reason: 'payment_failed' } });
    await opened.handler({ razorpay_order_id: 'o', razorpay_payment_id: 'p', razorpay_signature: 's' });
    expect(await done).toMatchObject({ success: true });
    expect(pending.markCaptured).toHaveBeenCalledWith('t1');
    expect(pending.forgetPayment).toHaveBeenCalledWith('t1');
    expect(pending.announceLeft).not.toHaveBeenCalled();
    expect(track.mock.calls.map((c) => c[0])).toEqual(['payment_start', 'payment_attempt_failed', 'payment_success']);
  });
});
