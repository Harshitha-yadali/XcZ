// Remembers a payment that was opened but never answered (tab closed, phone moved to
// the UPI app, page reloaded), so the next visit can tell "paid" from "left".
// Holds no personal data: transaction id, plan, amount.
import { supabase } from '../lib/supabaseClient';
import { track } from './funnel';

export interface LeftPayment { plan: string; amount: number }
interface Pending extends LeftPayment {
  id: string;
  at: number;
  /** Razorpay confirmed the money but our check failed: never ask "why did you leave". */
  captured?: boolean;
}

const KEY = 'pb_pending_payment';
const TAB_KEY = 'pb_pending_payment_tab';
const LEFT_EVENT = 'pb:payment-left';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
/** Another tab may still be paying, so only the same tab may ask sooner than this. */
const OTHER_TAB_WAIT_MS = 15 * 60 * 1000;

const read = (): Pending | null => {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null');
    return p && typeof p.id === 'string' && typeof p.at === 'number' ? p : null;
  } catch {
    return null;
  }
};
const write = (p: Pending) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
    sessionStorage.setItem(TAB_KEY, p.id);
  } catch { /* storage blocked: we only lose the reminder */ }
};

export const rememberPayment = (id: string, plan: string, amount: number) => write({ id, plan, amount, at: Date.now() });
export const markCaptured = (id: string) => {
  const p = read();
  if (p?.id === id) write({ ...p, captured: true });
};
export const forgetPayment = (id: string) => {
  try {
    if (read()?.id === id) localStorage.removeItem(KEY);
  } catch { /* nothing stored */ }
};

export const announceLeft = (left: LeftPayment) => window.dispatchEvent(new CustomEvent(LEFT_EVENT, { detail: left }));
export const onPaymentLeft = (listener: (left: LeftPayment) => void) => {
  const handle = (e: Event) => listener((e as CustomEvent<LeftPayment>).detail);
  window.addEventListener(LEFT_EVENT, handle);
  return () => window.removeEventListener(LEFT_EVENT, handle);
};

/**
 * What happened to the payment this browser opened last time.
 * `waitMs`: the webhook that adds credits can be a few seconds behind the UPI app.
 */
export async function checkPendingPayment(waitMs = 8000): Promise<{ state: 'paid' | 'left'; payment: LeftPayment } | null> {
  const p = read();
  if (!p) return null;
  const age = Date.now() - p.at;
  if (age > MAX_AGE_MS) { forgetPayment(p.id); return null; }
  let sameTab = false;
  try { sameTab = sessionStorage.getItem(TAB_KEY) === p.id; } catch { /* treat as another tab */ }
  if (!sameTab && age < OTHER_TAB_WAIT_MS) return null;

  const status = async () => {
    const { data, error } = await supabase.from('payment_transactions').select('status').eq('id', p.id).maybeSingle();
    return error ? null : (data?.status as string | undefined) ?? null;
  };
  let now = await status();
  if (now === 'pending') {
    await new Promise((r) => setTimeout(r, waitMs));
    now = await status();
  }
  // Answered meanwhile, signed in as someone else, or offline: say nothing.
  if (!now || read()?.id !== p.id) return null;

  const payment = { plan: p.plan, amount: p.amount };
  if (now === 'success') {
    forgetPayment(p.id);
    track('payment_success', { ...payment, recovered: true });
    return { state: 'paid', payment };
  }
  if (p.captured) return null;
  forgetPayment(p.id);
  return { state: 'left', payment };
}
