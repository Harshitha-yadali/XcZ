// Quick Scan sale pieces: a live countdown to the sale end, the timer boxes for the
// offers popup, and the small floating offer button shown on every page.
import React, { useEffect, useState } from 'react';
import { Flame, X } from 'lucide-react';
import { QUICK_SALE_ENDS_ISO } from '../../../supabase/functions/_shared/paymentCatalog';

const END = Date.parse(QUICK_SALE_ENDS_ISO);
const pad = (n: number) => String(n).padStart(2, '0');

/** Time left in the sale, ticking every second; null once it has ended. */
export function useSaleCountdown() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = END - now;
  if (left <= 0) return null;
  const s = Math.floor(left / 1000);
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/** "Ends in 06d 09h 12m 33s" as four boxes, for the offers popup. */
export const SaleTimer: React.FC = () => {
  const t = useSaleCountdown();
  if (!t) return null;
  return (
    <div className="flex items-center gap-1.5" role="timer" aria-label={`Sale ends in ${t.d} days ${t.h} hours ${t.m} minutes`}>
      {([['d', t.d], ['h', t.h], ['m', t.m], ['s', t.s]] as const).map(([unit, value]) => (
        <span key={unit} className="flex min-w-[46px] flex-col items-center rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1">
          <span className="font-mono text-lg font-bold tabular-nums text-white">{pad(value)}</span>
          <span className="text-[9px] uppercase tracking-wider text-slate-400">{{ d: 'days', h: 'hrs', m: 'min', s: 'sec' }[unit]}</span>
        </span>
      ))}
    </div>
  );
};

/** Floating "50% OFF" tab with the timer, on the middle of the right edge (the chatbot sits bottom-right). */
export const SaleFloatingBadge: React.FC<{ onOpen: () => void }> = ({ onOpen }) => {
  const t = useSaleCountdown();
  const [hidden, setHidden] = useState(() => {
    try { return sessionStorage.getItem('pb_sale_badge_hidden') === '1'; } catch { return false; }
  });
  if (!t || hidden) return null;
  return (
    <div className="fixed right-0 top-1/2 z-40 -translate-y-1/2">
      <button
        type="button"
        onClick={onOpen}
        className="flex items-center gap-2.5 rounded-l-2xl border border-r-0 border-emerald-400/40 bg-slate-900/95 py-2.5 pl-2.5 pr-3 text-left shadow-lg shadow-emerald-500/10 backdrop-blur hover:border-emerald-300 hover:pr-4 transition-all"
      >
        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950">
          <Flame className="h-5 w-5" aria-hidden="true" />
        </span>
        <span>
          <span className="block text-sm font-bold leading-tight text-white">50% OFF Quick Scan</span>
          <span className="block font-mono text-xs tabular-nums text-emerald-300">
            Ends in {t.d > 0 ? `${t.d}d ` : ''}{pad(t.h)}:{pad(t.m)}:{pad(t.s)}
          </span>
        </span>
      </button>
      <button
        type="button"
        aria-label="Hide offer"
        onClick={() => {
          setHidden(true);
          try { sessionStorage.setItem('pb_sale_badge_hidden', '1'); } catch { /* nothing to remember */ }
        }}
        className="absolute -left-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-slate-600 bg-slate-800 text-slate-400 hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
