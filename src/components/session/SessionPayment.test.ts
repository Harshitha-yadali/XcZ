import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ fetchFn: vi.fn(), bookSlot: vi.fn(), steps: [] as string[] }));
const service = { id: 's1', title: 'Session', price: 99900, bonus_credits: 0, promo_codes: [], highlights: [], time_slots: [] };
vi.mock('../../config/env', () => ({ fetchWithSupabaseFallback: m.fetchFn, getSupabaseEdgeFunctionUrl: (n: string) => n }));
vi.mock('../../contexts/AuthContext', () => {
  const user = { id: 'u1', name: 'A', email: 'a@example.test' };
  return { useAuth: () => ({ user }) };
});
vi.mock('../../lib/supabaseClient', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { access_token: 'token' } } }) },
    functions: { invoke: async () => ({ data: { success: true } }) },
  },
}));
vi.mock('../../services/sessionBookingService', () => ({
  sessionBookingService: { getActiveService: async () => service, getSlotLabel: (s: string) => s, bookSlot: m.bookSlot },
}));

import { SessionPayment } from './SessionPayment';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let opened: any;
let root: Root;
let box: HTMLElement;
let verifyOk = true;
const onSuccess = vi.fn();

beforeEach(async () => {
  vi.clearAllMocks();
  m.steps.length = 0;
  verifyOk = true;
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  m.fetchFn.mockImplementation(async (url: string) => {
    m.steps.push(url);
    return url === 'create-order'
      ? { ok: true, json: async () => ({ orderId: 'o1', keyId: 'k', transactionId: 't1', amount: 99900 }) }
      : { ok: verifyOk, json: async () => (verifyOk ? { success: true } : { success: false, error: 'bad' }) };
  });
  m.bookSlot.mockImplementation(async () => { m.steps.push('book'); return { success: true, booking_id: 'b1', score_check_credits: 5 }; });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).Razorpay = class { constructor(o: unknown) { opened = o; } open() {} };
  box = document.body.appendChild(document.createElement('div'));
  root = createRoot(box);
  await act(async () => root.render(createElement(SessionPayment, {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    service: service as any, selectedDate: '2027-02-01', selectedSlot: '10:00-11:00', onSuccess, onBack: () => {}, onSlotTaken: () => {},
  })));
  await act(async () => { [...box.querySelectorAll('button')].find((b) => b.textContent?.includes('Pay Now'))!.click(); });
});
afterEach(async () => { await act(async () => root.unmount()); box.remove(); vi.unstubAllGlobals(); });

const paid = { razorpay_order_id: 'o1', razorpay_payment_id: 'pay_1', razorpay_signature: 'sig' };

it('books the slot only after the server has confirmed the payment', async () => {
  expect(m.steps).toEqual(['create-order']);
  await act(async () => { await opened.handler(paid); });
  expect(m.steps).toEqual(['create-order', 'verify-payment', 'book']);
  expect(JSON.parse(m.fetchFn.mock.calls[1][1].body)).toEqual({ ...paid, transactionId: 't1' });
  expect(onSuccess).toHaveBeenCalledWith(expect.objectContaining({ score_check_credits: 5 }));
});

it('does not book when the payment is not confirmed, and shows the payment ID', async () => {
  verifyOk = false;
  await act(async () => { await opened.handler(paid); });
  expect(m.bookSlot).not.toHaveBeenCalled();
  expect(box.textContent).toContain('pay_1');
  expect(box.textContent).not.toContain('+0 JD');
});
