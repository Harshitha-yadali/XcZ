// Quick Scan sale pieces: a live countdown to the sale end, the timer boxes for the
// offers popup, and the small floating offer button shown on every page.
import React, { useEffect, useState } from 'react';
import { BadgePercent } from 'lucide-react';
import { findPaymentAddOn, QUICK_LIST_PRICE, QUICK_SALE_ENDS_ISO } from '../../../supabase/functions/_shared/paymentCatalog';

export const SALE_NAME = 'Placement Season Sale';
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
  const lastDay = t.d === 0; // final 24 hours: say so, in red
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="timer" aria-label={`Sale ends in ${t.d} days ${t.h} hours ${t.m} minutes`}>
      {([['d', t.d], ['h', t.h], ['m', t.m], ['s', t.s]] as const).map(([unit, value]) => (
        <span
          key={unit}
          className={`flex min-w-[46px] flex-col items-center rounded-lg border px-2 py-1 ${
            lastDay ? 'border-rose-500/60 bg-rose-500/10' : 'border-slate-700 bg-slate-800/80'
          }`}
        >
          <span className={`font-mono text-lg font-bold tabular-nums ${lastDay ? 'text-rose-300' : 'text-white'}`}>{pad(value)}</span>
          <span className="text-[9px] uppercase tracking-wider text-slate-400">{{ d: 'days', h: 'hrs', m: 'min', s: 'sec' }[unit]}</span>
        </span>
      ))}
      {lastDay && (
        <span className="ml-1 animate-pulse rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Last day</span>
      )}
    </div>
  );
};

/** Floating "50% OFF" tab with the timer, on the middle of the right edge (the chatbot sits bottom-right). */
export const SaleFloatingBadge: React.FC<{ onOpen: () => void }> = ({ onOpen }) => {
  const t = useSaleCountdown();
  // Real money against the list price (₹49 a resume): 5 resumes ₹245 → sale price, and the total % off.
  const pack = findPaymentAddOn('jd_optimization_quick_5_sale');
  const usual = (pack?.quantity ?? 0) * QUICK_LIST_PRICE;
  const sale = pack?.price ?? 0;
  if (!t || !usual || !sale) return null;
  const off = Math.round(((usual - sale) / usual) * 100);
  return (
    <div className="fixed right-0 top-1/2 z-40 -translate-y-1/2">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${SALE_NAME}: ${off}% off Quick Scan packs`}
        className="flex flex-col items-center gap-1 rounded-l-2xl border border-r-0 border-emerald-400/40 bg-slate-900/95 px-1.5 py-2 text-left shadow-lg shadow-emerald-500/10 backdrop-blur transition-all hover:border-emerald-300 sm:flex-row sm:gap-2.5 sm:py-2.5 sm:pl-2.5 sm:pr-3 sm:hover:pr-4"
      >
        <span className="flex h-8 w-8 flex-none items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950 sm:h-9 sm:w-9">
          <BadgePercent className="h-5 w-5" aria-hidden="true" />
        </span>
        {/* Phones: just the % and a short timer, so the page stays readable. */}
        <span className="flex flex-col items-center sm:hidden">
          <span className="text-[11px] font-extrabold leading-tight text-white">{off}%</span>
          <span className="text-[9px] font-bold uppercase leading-tight text-emerald-300">off</span>
          <span className="mt-0.5 font-mono text-[9px] tabular-nums text-amber-300">{t.d > 0 ? `${t.d}d` : `${pad(t.h)}:${pad(t.m)}`}</span>
        </span>
        <span className="hidden sm:block">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-300">{SALE_NAME}</span>
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
            {off}% OFF · 5 Quick Scans
          </span>
          <span className="block text-sm leading-tight">
            <span className="text-slate-500 line-through">₹{usual}</span>{' '}
            <span className="text-base font-extrabold text-white">₹{sale}</span>{' '}
            <span className="text-xs font-semibold text-emerald-300">Save ₹{usual - sale}</span>
          </span>
          <span className="block font-mono text-[11px] tabular-nums text-amber-300">
            Ends in {t.d > 0 ? `${t.d}d ` : ''}{pad(t.h)}:{pad(t.m)}:{pad(t.s)}
          </span>
        </span>
      </button>
    </div>
  );
};
