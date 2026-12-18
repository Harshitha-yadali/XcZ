// Animated Christmas offer poster shown when someone opens the site. Only appears while a live
// offer prices a single-resume item; prices open the pay popup, the main button the optimizer.
// It starts as a Santa gift box. Signed-in users open one a day: the server draws their own gift
// (open_santa_gift), held for 10 minutes and claimable once. Signed-out visitors are asked to sign in first.
import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { findPaymentAddOn, saleUsualPrice, SANTA_GIFTS, singleSaleAddOn } from '../../../supabase/functions/_shared/paymentCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabaseClient';
import { paymentService } from '../../services/paymentService';
import { useSaleCountdown } from './QuickSale';
import photo from '../../assets/offer-christmas.webp';

const pad = (n: number) => String(n).padStart(2, '0');

/** The single-resume prices in the live offer, struck against the real single price; null when there are none. */
export function posterPrices() {
  const prices = (['smart', 'deep'] as const).flatMap((tier) => {
    const item = singleSaleAddOn(tier);
    return item ? [{ tier, was: saleUsualPrice(item), now: item.price }] : [];
  });
  return prices.length ? prices : null;
}

export const OfferPoster: React.FC<{ onClose: () => void; onBuy: (tier: 'smart' | 'deep') => void; onStart: () => void; onSignIn: () => void }> = ({ onClose, onBuy, onStart, onSignIn }) => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const still = useReducedMotion();
  const t = useSaleCountdown();
  const prices = posterPrices();
  const card = useRef<HTMLDivElement>(null);
  const ended = !t || !prices;
  const single = prices?.length === 1 ? prices[0] : null;
  const [opened, setOpened] = useState(false);
  const [opening, setOpening] = useState(false);
  const [wantsOpen, setWantsOpen] = useState(false);
  const [prize, setPrize] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!expiresAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [expiresAt]);
  const leftMs = Math.max(0, expiresAt - now);
  const expired = expiresAt > 0 && leftMs === 0;
  const [claim, setClaim] = useState<'idle' | 'paying' | 'done'>('idle');
  const [claimError, setClaimError] = useState<string | null>(null);
  const gift = prize ? SANTA_GIFTS[prize] : undefined;
  const giftItem = gift ? findPaymentAddOn(gift.addOnId) : undefined;

  const openGift = async () => {
    if (opening) return;
    if (!isAuthenticated) { setWantsOpen(true); onSignIn(); return; }
    setOpening(true);
    const { data } = await supabase.rpc('open_santa_gift');
    // No gift (error, or after Christmas Week): the week offer shows.
    setPrize(data?.prize ?? null);
    setExpiresAt(data?.expires_at ? Date.parse(data.expires_at) : 0);
    setNow(Date.now());
    setTimeout(() => { setOpened(true); card.current?.focus(); }, still ? 0 : 650);
  };
  // Signed in from the box: open it straight away.
  useEffect(() => { if (wantsOpen && isAuthenticated) { setWantsOpen(false); openGift(); } }); // eslint-disable-line react-hooks/exhaustive-deps

  const claimGift = async () => {
    if (!gift || !giftItem || !user || claim !== 'idle' || expired) return;
    setClaim('paying');
    setClaimError(null);
    const { data: { session } } = await supabase.auth.getSession();
    const result = session
      ? await paymentService.processPayment(
          { planId: 'addon_only_purchase', amount: giftItem.price * 100, currency: 'INR' },
          user.email, user.name, session.access_token, undefined, 0, giftItem.price * 100, { [giftItem.id]: 1 },
        )
      : { success: false, error: 'Please sign in again.' };
    if (result.success) setClaim('done');
    else { setClaim('idle'); setClaimError(result.error || 'Payment did not go through. Please try again.'); }
  };
  const useGift = () => { onClose(); navigate(giftItem?.type === 'score_check' ? '/score-checker' : '/optimizer'); };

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
        className="relative max-h-[96dvh] w-full max-w-[400px] overflow-y-auto overflow-x-hidden rounded-3xl border border-red-400/40 bg-[#1a060a] text-white shadow-2xl shadow-red-600/30 outline-none"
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

        {!opened ? (
          <div className="flex flex-col items-center px-5 pb-6 pt-10 text-center">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-300"><span aria-hidden="true">🎅 </span>PrimoBoost AI Santa</p>
            <h2 id="offer-poster-title" className="mt-2 text-[clamp(1.5rem,7vw,1.9rem)] font-extrabold leading-tight">
              Santa left a gift<br /><span className="text-amber-300">for you</span>
            </h2>
            <p className="mt-1 text-sm text-slate-300">A new gift every day till 25 Dec</p>
            <button type="button" onClick={openGift} aria-label="Open your Christmas gift" className="relative mt-6 h-48 w-48 rounded-3xl outline-none focus-visible:ring-4 focus-visible:ring-amber-300">
              {/* Box wobbles until tapped; the lid flies off, then the offer shows. */}
              <motion.span
                aria-hidden="true"
                className="absolute inset-x-6 bottom-2 top-16 rounded-xl bg-gradient-to-b from-red-500 to-red-700 shadow-xl shadow-red-900/60"
                animate={still || opening ? undefined : { rotate: [0, -4, 4, -3, 3, 0] }}
                transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 1.1 }}
              >
                <span className="absolute inset-y-0 left-1/2 w-5 -translate-x-1/2 bg-amber-300" />
              </motion.span>
              <motion.span
                aria-hidden="true"
                className="absolute inset-x-3 top-10 h-9 rounded-lg bg-gradient-to-b from-red-400 to-red-600 shadow-lg"
                animate={opening ? { y: -140, rotate: -35, opacity: 0 } : still ? undefined : { y: [0, -6, 0] }}
                transition={opening ? { duration: 0.6, ease: 'easeOut' } : { duration: 0.9, repeat: Infinity, repeatDelay: 1.1 }}
              >
                <span className="absolute inset-y-0 left-1/2 w-5 -translate-x-1/2 bg-amber-300" />
                <span className="absolute -top-7 left-1/2 -translate-x-1/2 text-4xl leading-none">🎀</span>
              </motion.span>
              {opening && ['✨', '⭐', '❄️', '✨', '🎉', '⭐'].map((e, i) => (
                <motion.span
                  key={i}
                  aria-hidden="true"
                  className="absolute left-1/2 top-1/2 text-2xl"
                  initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
                  animate={{ x: Math.cos(i) * 110, y: Math.sin(i) * 90 - 40, opacity: 0, scale: 1.3 }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                >
                  {e}
                </motion.span>
              ))}
            </button>
            <button type="button" onClick={openGift} className="mt-5 flex min-h-[52px] w-full items-center justify-center rounded-full bg-amber-400 text-lg font-extrabold text-slate-950 shadow-lg shadow-amber-500/30 hover:bg-amber-300">
              Tap to open
            </button>
          </div>
        ) : gift && giftItem ? (
          <div className="px-5 pb-6 pt-10 text-center">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-300"><span aria-hidden="true">🎁 </span>Your Santa gift</p>
            <motion.h2 id="offer-poster-title" {...rise(0)} className="mt-2 text-[clamp(1.5rem,7vw,1.9rem)] font-extrabold leading-tight">{gift.label}</motion.h2>
            <motion.p {...rise(0.1)} className="mt-3 flex items-center justify-center gap-3">
              <s className="text-2xl font-bold text-slate-300">₹{gift.was}</s>
              <span className="text-6xl font-black leading-none text-amber-300">₹{giftItem.price}</span>
            </motion.p>
            {claim !== 'done' && !expired && (
              <p role="timer" aria-label={`Gift held for ${Math.ceil(leftMs / 60000)} more minutes`} className="mt-3 rounded-2xl border border-red-500/50 bg-red-950/60 px-3 py-2 text-sm font-bold text-red-100">
                Held for you for <span className="font-mono text-xl tabular-nums text-white">{pad(Math.floor(leftMs / 60000))}:{pad(Math.floor(leftMs / 1000) % 60)}</span>
              </p>
            )}
            {claim === 'done' ? (
              <>
                <p role="status" className="mt-4 rounded-2xl bg-emerald-900/50 px-3 py-2 font-bold text-emerald-200">Gift added to your account ✓</p>
                <button type="button" onClick={useGift} className="mt-3 flex min-h-[52px] w-full items-center justify-center rounded-full bg-amber-400 text-lg font-extrabold text-slate-950 hover:bg-amber-300">
                  {giftItem.type === 'score_check' ? 'Check my resume score' : 'Optimize my resume'}
                </button>
              </>
            ) : expired ? (
              <p role="status" className="mt-4 rounded-2xl bg-black/40 px-3 py-3 font-bold text-slate-200">This gift has expired. Come back tomorrow for a new Santa gift <span aria-hidden="true">🎅</span></p>
            ) : (
              <button type="button" onClick={claimGift} disabled={claim === 'paying'} className="mt-4 flex min-h-[52px] w-full items-center justify-center rounded-full bg-amber-400 text-lg font-extrabold text-slate-950 shadow-lg shadow-amber-500/30 hover:bg-amber-300 disabled:opacity-60">
                {claim === 'paying' ? 'Opening payment…' : `Claim for ₹${giftItem.price}`}
              </button>
            )}
            {claimError && <p role="alert" className="mt-2 text-sm text-red-300">{claimError}</p>}
            {prices && <button type="button" onClick={() => setPrize(null)} className="mt-3 text-sm font-semibold text-amber-200 underline">See all Christmas Week prices</button>}
          </div>
        ) : (<>
        {/* Photo drifts slowly; its bottom melts into the card. */}
        <div className="relative h-[min(38dvh,320px)] min-h-[150px] overflow-hidden">
          <motion.img
            src={photo}
            alt=""
            className="h-full w-full object-cover object-[50%_22%]"
            animate={still ? undefined : { scale: [1, 1.07, 1] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(26,6,10,.35),transparent_30%,transparent_50%,#1a060a)]" />
          <motion.p {...rise(0)} className="absolute left-3 top-3 rounded-full bg-red-600 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg">
            <span aria-hidden="true">🎄 </span>Christmas offer
          </motion.p>
        </div>

        <div className="relative z-10 -mt-9 px-4 pb-4 text-center">
          <motion.h2 id="offer-poster-title" {...rise(0.05)} className="text-[clamp(1.6rem,7.6vw,2.1rem)] font-extrabold leading-tight tracking-tight">
            {single ? <>Your job-ready resume<br /><span className="text-amber-300">at Christmas price</span></> : <>Match your resume <span className="text-amber-300">to the job</span></>}
          </motion.h2>

          {single ? (
            <motion.p {...rise(0.1)} className="mt-2 flex items-center justify-center gap-3">
              <span className="relative text-2xl font-bold text-slate-300">
                <s className="no-underline">₹{single.was}</s>
                <motion.span
                  aria-hidden="true"
                  className="absolute -left-1 -right-1 top-1/2 h-1 rounded bg-red-500"
                  style={{ rotate: -14, originX: 0.5 }}
                  initial={still ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.3, duration: 0.3 }}
                />
              </span>
              <motion.span
                className="text-6xl font-black leading-none text-amber-300"
                initial={still ? false : { scale: 0.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.35, type: 'spring', stiffness: 320, damping: 12 }}
              >
                ₹{single.now}
              </motion.span>
              <span className="rounded-lg bg-red-600 px-2 py-1 text-sm font-extrabold">{Math.round((1 - single.now / single.was) * 100)}% OFF</span>
            </motion.p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {prices.map(({ tier, was, now }) => (
                <button key={tier} type="button" onClick={() => onBuy(tier)} className="rounded-2xl border border-amber-300/60 bg-black/30 px-2 py-2.5 hover:bg-black/50">
                  <span className="block text-sm font-bold uppercase">{tier}</span>
                  <s className="text-slate-300">₹{was}</s>
                  <span className="block text-4xl font-extrabold leading-none text-amber-300">₹{now}</span>
                </button>
              ))}
            </div>
          )}

          {/* The real end of the offer: saleEndsAt(). */}
          <motion.div {...rise(0.15)} role="timer" aria-label={`Offer ends in ${t.d} days ${t.h} hours ${t.m} minutes`} className="mt-3 rounded-2xl border border-red-500/50 bg-red-950/60 px-3 py-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-red-200">{t.d === 0 ? 'Ends in' : `Ends in ${t.d}d`}</p>
            <div className="mt-1 flex items-center justify-center gap-1.5" aria-hidden="true">
              {([['hrs', t.h], ['min', t.m], ['sec', t.s]] as const).map(([unit, value], i) => (
                <React.Fragment key={unit}>
                  {i > 0 && <span className="pb-3 text-2xl font-bold text-red-300">:</span>}
                  <span className="flex min-w-[62px] flex-col items-center rounded-xl bg-black/50 px-2 py-1">
                    <span className={`font-mono text-3xl font-black tabular-nums ${unit === 'sec' ? 'text-red-400' : 'text-white'}`}>{pad(value)}</span>
                    <span className="text-[10px] uppercase tracking-wider text-slate-300">{unit}</span>
                  </span>
                </React.Fragment>
              ))}
            </div>
          </motion.div>

          <motion.button
            type="button"
            onClick={onStart}
            {...rise(0.2)}
            className="relative mt-3 flex min-h-[54px] w-full items-center justify-center overflow-hidden rounded-full bg-amber-400 text-lg font-extrabold text-slate-950 shadow-lg shadow-amber-500/30 hover:bg-amber-300"
          >
            {single ? `Get my resume for ₹${single.now}` : 'Optimize my resume'}
            {!still && (
              <motion.span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/60 to-transparent"
                animate={{ x: ['-130%', '430%'] }}
                transition={{ duration: 1.1, delay: 1.6, repeat: Infinity, repeatDelay: 2, ease: 'easeInOut' }}
              />
            )}
          </motion.button>
          <p className="mt-2 text-xs text-slate-300">
            {single ? `₹${single.now} per job. Buy as many as you want this week.` : 'One-time payment.'}
          </p>
        </div>
        </>)}
      </motion.div>
    </motion.div>
  );
};
