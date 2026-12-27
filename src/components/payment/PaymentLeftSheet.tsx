import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { track } from '../../services/funnel';
import { checkPendingPayment, onPaymentLeft, type LeftPayment } from '../../services/pendingPayment';
import { getSinglePrice } from '../../config/jdOptimizationTiers';

const ASKED_KEY = 'pb_payment_left_asked';
const ASK_AGAIN_MS = 24 * 60 * 60 * 1000;

const REASONS = [
  { id: 'price', label: 'The price is too high' },
  { id: 'upi_failed', label: 'UPI or my bank did not work' },
  { id: 'not_sure', label: 'Not sure it will help me' },
  { id: 'just_looking', label: 'I was only looking' },
] as const;
type Reason = (typeof REASONS)[number]['id'];

const answerFor = (reason: Reason, amount: number): string => {
  switch (reason) {
    case 'price': {
      const quick = getSinglePrice('quick');
      return amount > quick
        ? `Thanks for telling us. A Quick fix for one resume is ₹${quick}.`
        : 'Thanks for telling us. This helps us set a fair price.';
    }
    case 'upi_failed':
      return 'Sorry about that. Please try once more with another UPI app or a card. If money left your account, your credits come by themselves.';
    case 'not_sure':
      return 'Fair question. We rewrite your resume for one job and show the score before and after. We never add fake skills.';
    default:
      return 'No problem. Come back when you are ready.';
  }
};

const askedRecently = () => {
  try { return Date.now() - Number(localStorage.getItem(ASKED_KEY) || 0) < ASK_AGAIN_MS; } catch { return false; }
};

interface Props {
  userId?: string;
  /** A payment made in another app was found: refresh credits and tell the user. */
  onRecovered: (payment: LeftPayment) => void;
}

/** One tap: "What stopped you from paying?" Shown at most once a day, after a payment was left. */
export const PaymentLeftSheet: React.FC<Props> = ({ userId, onRecovered }) => {
  const [left, setLeft] = useState<LeftPayment | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);

  const ask = (payment: LeftPayment) => {
    if (askedRecently()) return;
    try { localStorage.setItem(ASKED_KEY, String(Date.now())); } catch { /* asks again next time */ }
    setAnswer(null);
    setLeft(payment);
  };

  useEffect(() => onPaymentLeft(ask), []);

  useEffect(() => {
    if (!userId) return;
    let live = true;
    checkPendingPayment()
      .then((r) => {
        if (!live || !r) return;
        if (r.state === 'paid') onRecovered(r.payment);
        else ask(r.payment);
      })
      .catch(() => { /* never break a page over this */ });
    return () => { live = false; };
    // Only when the signed-in user changes, not when the parent re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  if (!left) return null;

  const close = () => {
    if (!answer) track('payment_left_reason', { reason: 'closed', plan: left.plan, amount: left.amount });
    setLeft(null);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[110] p-3 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-96 sm:p-0">
      <div role="dialog" aria-labelledby="payment-left-title" className="rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl">
        <div className="flex items-start gap-2">
          <h2 id="payment-left-title" className="flex-1 pt-2 text-base font-semibold text-white">
            {answer ? 'Thank you' : 'What stopped you from paying?'}
          </h2>
          <button type="button" onClick={close} aria-label="Close" className="flex h-11 w-11 flex-none items-center justify-center rounded-full text-slate-400 hover:bg-slate-800 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        {answer ? (
          <p role="status" className="mt-1 text-sm leading-relaxed text-slate-300">{answer}</p>
        ) : (
          <div className="mt-2 grid gap-2">
            {REASONS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  track('payment_left_reason', { reason: r.id, plan: left.plan, amount: left.amount });
                  setAnswer(answerFor(r.id, left.amount));
                }}
                className="min-h-[44px] rounded-xl border border-slate-700 px-4 text-left text-sm font-medium text-slate-200 hover:border-emerald-400/60 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                {r.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
