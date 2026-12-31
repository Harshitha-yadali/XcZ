// Animated Year-End Offer poster shown when someone opens the site. Only appears while a live offer
// prices a single-resume item. The lowest price (one resume) leads; every button opens the offers popup.
import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { findPaymentAddOn, packSaleOff, QUICK_SALE_ADDON_IDS, SALE_NAME, SALE_NEXT_PRICES, SALE_PRICES_UP_LABEL, saleEndsAt, saleUsualPrice, singleSaleAddOn, untilWords } from '../../../supabase/functions/_shared/paymentCatalog';
import { useSaleCountdown } from './QuickSale';

const pad = (n: number) => String(n).padStart(2, '0');
const PACKS = [
  { id: 'jd_optimization_smart_5_sale', tier: 'smart', name: '5 Smart' },
  { id: 'jd_optimization_smart_10_sale', tier: 'smart', name: '10 Smart' },
  { id: 'jd_optimization_deep_5_sale', tier: 'deep', name: '5 Deep' },
  { id: 'jd_optimization_deep_10_sale', tier: 'deep', name: '10 Deep' },
  { id: 'jd_optimization_quick_10_sale', tier: 'quick', name: '10 Quick' },
] as const;

/** The single-resume prices in the live offer, struck against the list price; null when there are none. */
export function posterPrices() {
  const prices = (['smart', 'deep'] as const).flatMap((tier) => {
    const item = singleSaleAddOn(tier);
    return item ? [{ tier, was: saleUsualPrice(item), now: item.price }] : [];
  });
  return prices.length ? prices : null;
}

// Each burst: centre (percent of the sky), size, colour, start delay.
const BURSTS = [
  { x: 24, y: 42, r: 62, color: '#fbbf24', delay: 0 },
  { x: 74, y: 34, r: 72, color: '#34d399', delay: 0.7 },
  { x: 50, y: 62, r: 50, color: '#f472b6', delay: 1.4 },
];

const Fireworks: React.FC<{ still: boolean }> = ({ still }) => (
  <div aria-hidden="true" className="absolute inset-0">
    {BURSTS.map((b) => (
      <div key={b.color} className="absolute" style={{ left: `${b.x}%`, top: `${b.y}%` }}>
        {Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2;
          const end = { x: Math.cos(a) * b.r, y: Math.sin(a) * b.r };
          return (
            <motion.span
              key={i}
              className="absolute h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: b.color, boxShadow: `0 0 8px ${b.color}` }}
              initial={still ? { ...end, opacity: 0.8 } : { x: 0, y: 0, opacity: 0 }}
              animate={still ? undefined : { x: [0, end.x, end.x * 1.1], y: [0, end.y, end.y * 1.1 + 14], opacity: [1, 1, 0] }}
              transition={{ duration: 1.8, delay: b.delay, repeat: Infinity, repeatDelay: 1.2, ease: 'easeOut' }}
            />
          );
        })}
      </div>
    ))}
  </div>
);

export const OfferPoster: React.FC<{ onClose: () => void; onBuy: (tier: 'quick' | 'smart' | 'deep') => void }> = ({ onClose, onBuy }) => {
  const still = Boolean(useReducedMotion());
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

  const hero = prices.reduce((low, p) => (p.now < low.now ? p : low));
  const label = (tier: 'smart' | 'deep') => `1 ${tier === 'smart' ? 'Smart' : 'Deep'} resume`;
  const tiles = [
    ...prices.filter((p) => p !== hero).map((p) => ({ key: p.tier as string, tier: p.tier as 'quick' | 'smart' | 'deep', name: p.tier === 'smart' ? '1 Smart' : '1 Deep', was: p.was, now: p.now })),
    ...PACKS.flatMap((k) => {
      const item = QUICK_SALE_ADDON_IDS.includes(k.id) ? findPaymentAddOn(k.id) : undefined;
      return item ? [{ key: k.id as string, tier: k.tier as 'quick' | 'smart' | 'deep', name: k.name, was: saleUsualPrice(item), now: item.price }] : [];
    }),
  ];
  const packOff = packSaleOff();
  const nextPrice = SALE_NEXT_PRICES?.[`jd_optimization_${hero.tier}_1_sale`];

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
        className="relative max-h-[96dvh] w-full max-w-[400px] overflow-y-auto overflow-x-hidden rounded-3xl border border-indigo-400/40 bg-[#0d0b26] text-white shadow-2xl shadow-indigo-600/30 outline-none"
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

        <div className="relative h-[170px] overflow-hidden bg-[radial-gradient(ellipse_at_50%_110%,#4338ca,#0d0b26_70%)]">
          <Fireworks still={still} />
          <p className="absolute left-3 top-3 rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg">{SALE_NAME}</p>
          <p aria-hidden="true" className="absolute inset-x-0 bottom-3 text-center text-6xl font-black tracking-tight text-white drop-shadow-[0_2px_14px_rgba(13,11,38,.9)]">2027</p>
        </div>

        <div className="px-4 pb-5 pt-3 text-center">
          <motion.h2 id="offer-poster-title" {...rise(0.05)} className="text-[clamp(1.4rem,6.6vw,1.8rem)] font-extrabold leading-tight tracking-tight">
            New year, <span className="text-amber-300">new job</span>
          </motion.h2>
          <p className="mt-1 text-sm text-slate-300">Your resume, rewritten to match each job you apply for</p>

          <motion.button type="button" onClick={() => onBuy(hero.tier)} {...rise(0.1)} className="mt-3 block w-full rounded-2xl border-2 border-amber-300 bg-amber-300/10 px-3 py-3 hover:bg-amber-300/20">
            <span className="block text-base font-bold">{label(hero.tier)}</span>
            <span className="mt-1 flex items-center justify-center gap-3">
              <s className="text-xl font-bold text-slate-300">₹{hero.was}</s>
              <span className="text-5xl font-black leading-none text-amber-300">₹{hero.now}</span>
              <span className="rounded-lg bg-rose-600 px-2 py-1 text-sm font-extrabold">{Math.round((1 - hero.now / hero.was) * 100)}% OFF</span>
            </span>
            <span className="mt-2 block text-sm font-semibold text-white">
              ₹{hero.now} till {untilWords(saleEndsAt())}. {nextPrice ? `₹${nextPrice} from ${SALE_PRICES_UP_LABEL}.` : 'Then the offer is over.'}
            </span>
          </motion.button>

          {packOff && (
            <p className="mt-3 rounded-xl bg-rose-600 px-3 py-2 text-base font-extrabold">Today only: {packOff}% OFF Smart and Deep packs</p>
          )}

          <div className={`mt-2.5 grid gap-2.5 ${tiles.length < 2 ? '' : tiles.length % 3 === 0 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {tiles.map((tile) => (
              <button key={tile.key} type="button" onClick={() => onBuy(tile.tier)} className="rounded-2xl border border-indigo-300/40 bg-white/5 px-2 py-2.5 hover:bg-white/10">
                <span className="block text-sm font-bold">{tile.name}</span>
                <s className="block text-sm text-slate-300">₹{tile.was}</s>
                <span className="text-2xl font-extrabold text-white">₹{tile.now}</span>
              </button>
            ))}
          </div>

          {/* The real end of the offer: saleEndsAt(). */}
          <p role="timer" aria-label={`${nextPrice ? 'Price goes up' : 'Offer ends'} in ${t.d} days ${t.h} hours ${t.m} minutes`} className="mt-3 text-sm text-slate-200">
            {nextPrice ? 'Price goes up in' : 'Offer ends in'}{' '}
            <span className="font-mono font-bold tabular-nums text-amber-300">{t.d > 0 ? `${t.d}d ` : ''}{pad(t.h)}:{pad(t.m)}:{pad(t.s)}</span>
          </p>

          <button type="button" onClick={() => onBuy(hero.tier)} className="mt-3 flex min-h-[52px] w-full items-center justify-center rounded-full bg-amber-400 text-lg font-extrabold text-slate-950 shadow-lg shadow-amber-500/30 hover:bg-amber-300">
            {`Get ${label(hero.tier)} for ₹${hero.now}`}
          </button>
          <p className="mt-2 text-xs text-slate-300">One-time payment.</p>
        </div>
      </motion.div>
    </motion.div>
  );
};
