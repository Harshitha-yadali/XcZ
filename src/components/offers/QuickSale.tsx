// Quick Scan sale pieces: a live countdown to the sale end, the timer boxes for the
// offers popup, and the small floating offer button shown on every page.
import React, { useEffect, useState } from 'react';
import { BadgePercent } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { findPaymentAddOn, QUICK_SALE_ADDON_IDS, SALE_NAME, SALE_NEXT_PRICES, saleEndsAt, saleUsualPrice } from '../../../supabase/functions/_shared/paymentCatalog';

export { SALE_NAME };
const ROTATING_OFFERS = [
  { id: 'jd_optimization_smart_1_sale', name: 'Smart Optimize' },
  { id: 'jd_optimization_deep_1_sale', name: 'Deep Optimize' },
  { id: 'jd_optimization_quick_5_sale', name: 'Quick Scans' },
  { id: 'jd_optimization_smart_10_sale', name: 'Smart Optimizes' },
  { id: 'jd_optimization_deep_10_sale', name: 'Deep Optimizes' },
];
const pad = (n: number) => String(n).padStart(2, '0');

/** Time left in the sale, ticking every second; null once it has ended. */
export function useSaleCountdown() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = saleEndsAt() - now;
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
    <div className="flex flex-wrap items-center gap-1.5" role="timer" aria-label={`This price ends in ${t.d} days ${t.h} hours ${t.m} minutes`}>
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
        <span className="ml-1 animate-pulse rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">{SALE_NEXT_PRICES ? 'Last day at this price' : 'Last day'}</span>
      )}
    </div>
  );
};

/**
 * A looping example: a resume is scanned, its ATS score climbs 61 → 95, and a happy
 * "Ready to apply" pops up. Illustrative (labelled "Example"), not a promised result.
 */
export const ResumeScanDemo: React.FC = () => {
  const reduce = useReducedMotion();
  const [score, setScore] = useState(reduce ? 95 : 61);
  useEffect(() => {
    if (reduce) return;
    let n = 61;
    let hold = 0;
    const timer = setInterval(() => {
      if (n < 95) { n += 1; setScore(n); return; }
      if (++hold > 40) { n = 61; hold = 0; setScore(n); } // ~2s at the top, then again
    }, 50);
    return () => clearInterval(timer);
  }, [reduce]);
  const done = score >= 95;
  const ring = 2 * Math.PI * 18;
  return (
    <div className="relative mt-4 flex items-center gap-3 rounded-xl border border-slate-700/70 bg-slate-800/40 p-3" aria-hidden="true">
      <span className="absolute right-2 top-1.5 text-[9px] uppercase tracking-wider text-slate-500">Example</span>
      {/* The resume, with a scan line sweeping down it */}
      <div className="relative h-[60px] w-12 flex-none overflow-hidden rounded-md bg-slate-100 p-1.5 shadow">
        <div className="mb-1 h-1.5 w-7 rounded bg-slate-500" />
        {[10, 8, 9, 6, 9, 7].map((w, i) => (
          <div key={i} className="mb-1 h-1 rounded bg-slate-300" style={{ width: `${w * 4}px` }} />
        ))}
        {!reduce && (
          <motion.div
            className="absolute inset-x-0 h-3 bg-gradient-to-b from-transparent via-emerald-400/60 to-transparent"
            animate={{ top: ['-15%', '100%'] }}
            transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 2.2, ease: 'linear' }}
          />
        )}
      </div>
      <span className="text-slate-500">→</span>
      {/* The ATS score ring filling up */}
      <div className="relative h-12 w-12 flex-none">
        <svg viewBox="0 0 44 44" className="h-12 w-12 -rotate-90">
          <circle cx="22" cy="22" r="18" fill="none" stroke="rgb(51 65 85)" strokeWidth="4" />
          <circle
            cx="22" cy="22" r="18" fill="none" strokeWidth="4" strokeLinecap="round"
            stroke={done ? 'rgb(52 211 153)' : 'rgb(251 191 36)'}
            strokeDasharray={ring} strokeDashoffset={ring * (1 - score / 100)}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-white">{score}</span>
      </div>
      <div className="min-w-0">
        <p className="text-[11px] text-slate-400">ATS score</p>
        <motion.p
          key={done ? 'done' : 'scanning'}
          initial={reduce ? false : { opacity: 0, y: 6, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className={`text-sm font-semibold ${done ? 'text-emerald-300' : 'text-amber-300'}`}
        >
          {done ? 'Ready to apply! 😊' : 'Tailoring to the job…'}
        </motion.p>
      </div>
    </div>
  );
};

/** Floating "50% OFF" tab with the timer, on the middle of the right edge (the chatbot sits bottom-right). */
export const SaleFloatingBadge: React.FC<{ onOpen: () => void }> = ({ onOpen }) => {
  const t = useSaleCountdown();
  // Rotates through one offer per tier every 4s. Real money against each tier's list price per resume.
  const [slot, setSlot] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSlot(i => (i + 1) % ROTATING_OFFERS.length), 4000);
    return () => clearInterval(timer);
  }, []);
  const live = ROTATING_OFFERS.filter((o) => QUICK_SALE_ADDON_IDS.includes(o.id));
  const offer = live[slot % Math.max(1, live.length)];
  const pack = findPaymentAddOn(offer?.id);
  const usual = saleUsualPrice(pack);
  const sale = pack?.price ?? 0;
  if (!t || !offer || !usual || !sale) return null;
  const off = Math.round(((usual - sale) / usual) * 100);
  return (
    <div className="fixed right-0 top-1/2 z-40 -translate-y-1/2">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${SALE_NAME}: ${off}% off ${pack?.quantity} ${offer.name}`}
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
            {off}% OFF · {pack?.quantity} {offer.name}
          </span>
          <span className="block text-sm leading-tight">
            <span className="text-slate-500 line-through">₹{usual}</span>{' '}
            <span className="text-base font-extrabold text-white">₹{sale}</span>{' '}
            <span className="text-xs font-semibold text-emerald-300">Save ₹{usual - sale}</span>
          </span>
          <span className="block font-mono text-[11px] tabular-nums text-amber-300">
            {SALE_NEXT_PRICES ? 'Goes up in' : 'Ends in'} {t.d > 0 ? `${t.d}d ` : ''}{pad(t.h)}:{pad(t.m)}:{pad(t.s)}
          </span>
        </span>
      </button>
    </div>
  );
};
