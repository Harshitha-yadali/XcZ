import React, { useEffect, useState } from 'react';
import { Check, Loader2, Sparkles, X } from 'lucide-react';
import {
  DEFAULT_JD_OPTIMIZATION_TIER,
  JD_OPTIMIZATION_TIERS,
  getSinglePrice,
  type JdOptimizationPackageSize,
  type JdOptimizationTier,
  type JdOptimizationTierId,
} from '../../config/jdOptimizationTiers';
import { findPaymentAddOn, isQuickSaleOn, QUICK_SALE_ADDON_IDS, singleSaleAddOn } from '../../../supabase/functions/_shared/paymentCatalog';

interface OptimizationQualityModalProps {
  isOpen: boolean;
  processingTier: JdOptimizationTierId | null;
  error?: string | null;
  /** Optimizations already paid for, by tier. */
  creditsFor: (tierId: JdOptimizationTierId) => number;
  onClose: () => void;
  onChoose: (tierId: JdOptimizationTierId, packageSize: JdOptimizationPackageSize) => void | Promise<void>;
  /** Opens the sale packs. The banner shows them, so the picker must too. */
  onShowOffers?: () => void;
}

/** This tier's smallest sale pack while the sale runs, e.g. { qty: 5, price: 45 }. */
const salePack = (tierId: JdOptimizationTierId) => {
  if (!isQuickSaleOn()) return null;
  const id = QUICK_SALE_ADDON_IDS.find((x) => x.startsWith(`jd_optimization_${tierId}_`));
  const addOn = id ? findPaymentAddOn(id) : null;
  return addOn && addOn.quantity > 1 ? { qty: addOn.quantity, price: addOn.price } : null;
};

// Users found the old 10-row comparison table unclear (most rows were the same
// for every plan). Now: 3 cards in one row, each saying only what differs.
const targetText = (tier: JdOptimizationTier) =>
  tier.target.kind === 'gain' ? `Aims +${tier.target.points} points` : `Aims ${tier.target.points}+ score`;

const extraText: Record<JdOptimizationTierId, string> = {
  quick: 'Fast rewrite',
  smart: 'Stronger AI + project check',
  deep: 'Best AI + interview Qs + cover letter',
};

const shared = [
  'Rewritten for this job description',
  'Score before and after',
  'Never adds fake skills or numbers',
  'Edit, then download PDF or Word',
];

export const OptimizationQualityModal: React.FC<OptimizationQualityModalProps> = ({
  isOpen,
  processingTier,
  error,
  creditsFor,
  onClose,
  onChoose,
  onShowOffers,
}) => {
  const [selected, setSelected] = useState<JdOptimizationTierId>(DEFAULT_JD_OPTIMIZATION_TIER);

  useEffect(() => {
    if (isOpen) setSelected(DEFAULT_JD_OPTIMIZATION_TIER);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !processingTier) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, processingTier, onClose]);

  if (!isOpen) return null;

  // While single Smart and Deep are on sale, show just those two (plus any plan already paid for).
  const saleOn = Boolean(singleSaleAddOn('smart') && singleSaleAddOn('deep'));
  const tiers = JD_OPTIMIZATION_TIERS.filter((t) => !saleOn || singleSaleAddOn(t.id) || creditsFor(t.id) >= t.creditCost);
  const tier = JD_OPTIMIZATION_TIERS.find((t) => t.id === selected) ?? JD_OPTIMIZATION_TIERS[1];
  const pack = tier.packages.find((p) => p.size === 1) ?? tier.packages[0];
  const payPrice = getSinglePrice(tier.id);
  const hasCredit = creditsFor(tier.id) >= tier.creditCost;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !processingTier) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="optimization-quality-title"
        aria-busy={Boolean(processingTier)}
        className="max-h-[95dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700/60 bg-slate-900 p-4 shadow-2xl sm:p-6"
      >
        <div className="flex items-start gap-2">
          <div className="flex-1">
            <h2 id="optimization-quality-title" className="text-lg font-bold text-white sm:text-xl">Pick your plan</h2>
            <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">{tiers.length === 2 ? 'Both' : 'All 3'} rewrite your resume for this job. Higher plans aim for a higher score.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(processingTier)}
            aria-label="Close"
            className="-mr-1 -mt-1 flex h-10 w-10 flex-none items-center justify-center rounded-full text-slate-400 hover:bg-slate-700/50 hover:text-white disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div role="alert" className="mt-3 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-xs text-rose-200">{error}</div>
        )}

        <div role="radiogroup" aria-label="Plan" className={`mt-5 grid ${tiers.length === 2 ? 'grid-cols-2' : 'grid-cols-3'} gap-2 sm:gap-3`}>
          {tiers.map((t) => {
            const on = t.id === selected;
            const regular = (t.packages.find((p) => p.size === 1) ?? t.packages[0]).offerPrice;
            const price = singleSaleAddOn(t.id)?.price ?? regular;
            const struck = price < regular && creditsFor(t.id) < t.creditCost;
            const sale = onShowOffers && creditsFor(t.id) < t.creditCost ? salePack(t.id) : null;
            return (
              <div key={t.id} className="flex flex-col gap-1">
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setSelected(t.id)}
                disabled={Boolean(processingTier)}
                className={`relative flex flex-col items-center rounded-xl border-2 px-1.5 pb-3 pt-4 text-center transition-colors sm:px-3 ${
                  on ? 'border-emerald-400 bg-emerald-400/10' : 'border-slate-700 bg-slate-800/50 hover:border-slate-500'
                }`}
              >
                {t.id === 'smart' && (
                  <span className="absolute -top-2.5 rounded-full bg-emerald-400 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-950 sm:text-[10px]">
                    Recommended
                  </span>
                )}
                <span className="text-xs font-semibold text-white sm:text-base">{t.name}</span>
                <span className="mt-1 text-lg font-bold text-white sm:text-2xl">
                  {struck && <s className="mr-1 text-xs font-medium text-slate-400 sm:text-sm">₹{regular}</s>}
                  {creditsFor(t.id) >= t.creditCost ? '1 credit' : `₹${price}`}
                </span>
                <span className={`mt-1 text-[10px] font-semibold sm:text-xs ${on ? 'text-emerald-300' : 'text-slate-300'}`}>{targetText(t)}</span>
                <span className="mt-1 text-[10px] leading-tight text-slate-400 sm:text-xs">{extraText[t.id]}</span>
              </button>
              {sale && (
                <button
                  type="button"
                  onClick={onShowOffers}
                  disabled={Boolean(processingTier)}
                  className="min-h-9 rounded-lg border border-amber-400/40 bg-amber-400/10 px-1 text-[10px] font-semibold text-amber-200 hover:bg-amber-400/20 sm:text-xs"
                >
                  Sale: {sale.qty} for ₹{sale.price}
                </button>
              )}
              </div>
            );
          })}
        </div>

        <ul className="mt-4 grid grid-cols-1 gap-1.5 text-xs text-slate-300 sm:grid-cols-2 sm:text-sm">
          {shared.map((s) => (
            <li key={s} className="flex items-center gap-2">
              <Check className="h-4 w-4 flex-none text-emerald-400" aria-hidden="true" />{s}
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => onChoose(tier.id, pack.size)}
          disabled={Boolean(processingTier)}
          className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 font-semibold text-slate-950 hover:from-emerald-500 hover:to-cyan-500 disabled:opacity-60"
        >
          {processingTier ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
          {processingTier ? 'Processing…' : hasCredit ? `Continue with ${tier.name} · 1 credit` : `Continue with ${tier.name} · ₹${payPrice}`}
        </button>
        {!hasCredit && (
          <p className="mt-2 text-center text-xs text-slate-400">Pay once, no subscription · UPI, card or netbanking through Razorpay</p>
        )}
      </div>
    </div>
  );
};

export default OptimizationQualityModal;
