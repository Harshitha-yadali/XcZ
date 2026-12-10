// Animated one-day-offer poster shown when someone opens the site. Only appears while a live
// offer prices a single-resume item; prices open the pay popup, the main button the optimizer.
import React, { useEffect, useRef } from 'react';
import { ArrowRight, ClipboardList, FileCheck2, FileUp, X } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { saleUsualPrice, singleSaleAddOn } from '../../../supabase/functions/_shared/paymentCatalog';
import { useSaleCountdown } from './QuickSale';
import photo from '../../assets/offer-poster.webp';

const STEPS = [
  { icon: FileUp, label: 'Upload resume' },
  { icon: ClipboardList, label: 'Paste job description' },
  { icon: FileCheck2, label: 'Get optimized resume' },
];
const pad = (n: number) => String(n).padStart(2, '0');

/** The single-resume prices in the live offer, struck against the real single price; null when there are none. */
export function posterPrices() {
  const prices = (['smart', 'deep'] as const).flatMap((tier) => {
    const item = singleSaleAddOn(tier);
    return item ? [{ tier, was: saleUsualPrice(item), now: item.price }] : [];
  });
  return prices.length ? prices : null;
}

export const OfferPoster: React.FC<{ onClose: () => void; onBuy: (tier: 'smart' | 'deep') => void; onStart: () => void }> = ({ onClose, onBuy, onStart }) => {
  const still = useReducedMotion();
  const t = useSaleCountdown();
  const prices = posterPrices();
  const card = useRef<HTMLDivElement>(null);
  const ended = !t || !prices;

  useEffect(() => { if (ended) onClose(); }, [ended, onClose]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    card.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab') return;
      const buttons = card.current?.querySelectorAll('button');
      if (!buttons?.length) return;
      const [first, last] = [buttons[0], buttons[buttons.length - 1]];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === card.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, [onClose]);

  if (ended) return null;

  const rise = (delay: number) => (still ? {} : {
    initial: { opacity: 0, y: 22 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  });

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm"
      initial={still ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="offer-poster-title"
        tabIndex={-1}
        className="relative max-h-[96dvh] w-full max-w-[400px] overflow-y-auto overflow-x-hidden rounded-3xl border border-amber-300/30 bg-[#070d14] text-white shadow-2xl shadow-amber-500/20 outline-none"
        initial={still ? false : { opacity: 0, scale: 0.86, y: 40 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 22 }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close offer"
          className="absolute right-2 top-2 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/85"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="relative z-10 px-5 pt-6 text-center">
          <motion.p {...rise(0.2)} className="px-8 text-base font-semibold sm:text-lg">Same resume for every job?</motion.p>
          <motion.h2 id="offer-poster-title" {...rise(0.35)} className="mt-1 text-[clamp(1.75rem,8.6vw,2.25rem)] font-extrabold leading-tight tracking-tight text-amber-400">
            Match it to the job.
          </motion.h2>
        </div>

        {/* The photo drifts slowly; the bottom melts into the card. */}
        <div className="relative -mt-3 h-[min(34dvh,290px)] min-h-[130px] overflow-hidden">
          <motion.img
            src={photo}
            alt=""
            className="h-full w-full object-cover object-[50%_20%]"
            animate={still ? undefined : { scale: [1, 1.08, 1] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          />
          <div className="absolute inset-0 bg-[linear-gradient(#070d14,transparent_22%,transparent_62%,#070d14)]" />
        </div>

        <div className="relative z-10 -mt-7 px-4 pb-4">
          <ol className="grid grid-cols-3 gap-2">
            {STEPS.map(({ icon: Icon, label }, i) => (
              <motion.li key={label} {...rise(0.55 + i * 0.18)} className="relative list-none">
                {/* Each step lights up in turn: 1, 2, 3, repeat. */}
                <motion.div
                  className="flex h-full flex-col items-center gap-1.5 rounded-2xl border border-slate-600 bg-slate-900/95 px-1.5 py-2.5 text-center"
                  animate={still ? undefined : { borderColor: ['#475569', '#fbbf24', '#475569', '#475569'], y: [0, -4, 0, 0] }}
                  transition={{ duration: 3.6, times: [0, 0.14, 0.33, 1], delay: 1.4 + i * 1.2, repeat: Infinity }}
                >
                  <Icon className="h-6 w-6 text-amber-400" aria-hidden="true" />
                  <span className="text-xs font-semibold leading-tight">{label}</span>
                </motion.div>
                {i < 2 && <ArrowRight className="absolute -right-[11px] top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-amber-400" aria-hidden="true" />}
              </motion.li>
            ))}
          </ol>

          <div className={`mt-3 grid ${prices.length === 1 ? 'grid-cols-1' : 'grid-cols-2'} gap-2.5`}>
            {prices.map(({ tier, was, now }, i) => (
              <motion.button
                key={tier}
                type="button"
                onClick={() => onBuy(tier)}
                {...rise(1.1 + i * 0.12)}
                aria-label={`${tier === 'smart' ? 'Smart' : 'Deep'}, one resume: ₹${now}, usual price ₹${was}`}
                className="rounded-2xl border border-amber-400/60 bg-slate-900 px-2 py-2.5 text-center hover:bg-slate-800"
              >
                <span className="block text-sm font-bold uppercase tracking-wide">{tier}</span>
                <span className="relative inline-block text-base font-semibold text-slate-300">
                  ₹{was}
                  <motion.span
                    className="absolute -left-1.5 -right-1.5 top-1/2 h-0.5 bg-rose-500"
                    style={{ rotate: -18, originX: 0.5 }}
                    initial={still ? false : { scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 1.6 + i * 0.15, duration: 0.35 }}
                  />
                </span>
                <motion.span
                  className="block text-4xl font-extrabold leading-none text-amber-400"
                  initial={still ? false : { scale: 0.3, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 1.9 + i * 0.15, type: 'spring', stiffness: 320, damping: 13 }}
                >
                  ₹{now}
                </motion.span>
                <span className="mt-1 block text-[11px] text-slate-300">{prices.length === 1 ? 'for your first resume' : 'for 1 resume'}</span>
              </motion.button>
            ))}
          </div>

          <motion.button
            type="button"
            onClick={onStart}
            {...rise(1.35)}
            className="relative mt-3 flex min-h-[50px] w-full items-center justify-center overflow-hidden rounded-full bg-amber-400 text-lg font-extrabold text-slate-950 hover:bg-amber-300"
          >
            {prices.length === 1 ? `Optimize my first resume · ₹${prices[0].now}` : 'Optimize my resume'}
            {!still && (
              <motion.span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/60 to-transparent"
                animate={{ x: ['-130%', '430%'] }}
                transition={{ duration: 1.1, delay: 2.4, repeat: Infinity, repeatDelay: 2.4, ease: 'easeInOut' }}
              />
            )}
          </motion.button>
          <p className="mt-2 text-center text-xs text-slate-300">
            {t.d === 0 ? 'Today only. Ends in ' : 'Ends in '}
            <span className="font-mono font-bold tabular-nums text-amber-300">{t.d > 0 ? `${t.d}d ` : ''}{pad(t.h)}:{pad(t.m)}:{pad(t.s)}</span>
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
};
