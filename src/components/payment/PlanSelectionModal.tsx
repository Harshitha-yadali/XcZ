// src/components/payment/PlanSelectionModal.tsx
import React, { useState } from 'react';
import { isQuickSaleOn, packSaleOff, QUICK_SALE_ADDON_IDS, SALE_END_LABEL, SALE_NEXT_PRICES, SALE_PRICES_UP_LABEL, saleUsualPrice, singleSaleAddOn } from '../../../supabase/functions/_shared/paymentCatalog';
import { ResumeScanDemo, SALE_NAME, SaleTimer } from '../offers/QuickSale';
import { motion, useReducedMotion } from 'framer-motion';
import { X, Sparkles, Target, Briefcase, Loader2, CheckCircle, AlertCircle, PlusCircle, TrendingUp, MessageCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { paymentService } from '../../services/paymentService';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabaseClient';

interface PlanSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCareerPlans: () => void;
  onSubscriptionSuccess: () => void;
  onShowAlert: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error', actionText?: string, onAction?: () => void) => void;
  triggeredByFeatureId?: string;
  /** Which tier tab the offers popup opens on. */
  initialOfferTier?: 'quick' | 'smart' | 'deep';
  // NEW PROP: Callback for successful add-on purchase
  onAddonPurchaseSuccess?: (featureId: string) => void | Promise<void>;
  /** Signed-out buyer: open sign-in, then come back to this popup. */
  onRequireSignIn?: () => void;
}

export const PlanSelectionModal: React.FC<PlanSelectionModalProps> = ({
  isOpen,
  onClose,
  onSelectCareerPlans,
  onSubscriptionSuccess,
  onShowAlert,
  triggeredByFeatureId,
  initialOfferTier = 'smart',
  onAddonPurchaseSuccess, // Destructure the new prop
  onRequireSignIn,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offerTier, setOfferTier] = useState<'quick' | 'smart' | 'deep'>(initialOfferTier);
  const reduceMotion = useReducedMotion();

  if (!isOpen) return null;

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const getFeatureConfig = () => {
    switch (triggeredByFeatureId) {
      case 'guided-builder':
        return {
          title: 'Get Your Role-Ready Resume',
          description: 'AI writes your resume for the role you chose, ready to download as PDF and Word',
          icon: <PlusCircle className="w-5 h-5" />,
          addOnId: 'guided_resume_build_single_purchase',
          redirectPath: '/guided-builder',
          price: 99, // Must match paymentCatalog.ts (server charges this)
          mrp: 299, // Shown struck through
          discountPercentage: ((299 - 99) / 299 * 100).toFixed(0),
        };
      case 'score-checker':
        return {
          title: 'Get Resume Score Check',
          description: 'Purchase a single resume score analysis',
          icon: <TrendingUp className="w-5 h-5" />,
          addOnId: 'resume_score_check_single_purchase',
          redirectPath: '/score-checker',
          price: 9, // New discounted price
          mrp: 19, // Original price
          discountPercentage: ((19 - 9) / 19 * 100).toFixed(0), // Calculate discount
        };
      case 'linkedin-generator':
        return {
          title: 'Get LinkedIn Messages',
          description: 'Purchase LinkedIn message generation credits',
          icon: <MessageCircle className="w-5 h-5" />,
          addOnId: 'linkedin_messages_50_purchase',
          redirectPath: '/linkedin-generator',
          price: 29,
          mrp: 29, // Assuming no discount for this one, or adjust as needed
          discountPercentage: 0,
        };
      case 'auto-apply':
        return {
          title: 'Auto Apply credits',
          description: 'We tailor your resume, fill the form and send it for you',
          icon: <Briefcase className="w-5 h-5" />,
          addOnId: 'auto_apply_5',
          redirectPath: '/jobs',
          price: 129,
          mrp: 129,
          discountPercentage: 0,
          packs: ['auto_apply_1', 'auto_apply_5', 'auto_apply_10', 'auto_apply_25'],
          heading: 'Buy Auto Apply credits',
          subheading: 'We tailor your resume, fill the form and send it for you. 1 credit = 1 job.',
        };
      case 'offers':
        return {
          title: 'Offers',
          description: `Packs on sale until ${SALE_END_LABEL}`,
          icon: <Sparkles className="w-5 h-5" />,
          addOnId: 'jd_optimization_quick_5_sale',
          redirectPath: '/optimizer',
          price: 45,
          mrp: 89,
          discountPercentage: 50,
          packs: isQuickSaleOn() ? QUICK_SALE_ADDON_IDS : [],
          heading: "This week's offers",
          subheading: isQuickSaleOn()
            ? `Packs on sale until ${SALE_END_LABEL}. Buy more, pay less per resume.`
            : 'The sale has ended.',
        };
      default: // This will be for 'optimizer' by default
        return {
          title: 'Quick 5 Package',
          description: 'Purchase 5 Quick Scan credits',
          icon: <Target className="w-5 h-5" />,
          addOnId: 'jd_optimization_quick_5',
          redirectPath: '/optimizer',
          price: 89,
          mrp: 245,
          discountPercentage: 64,
        };
    }
  };

  const featureConfig = getFeatureConfig();
  // Features sold in packs (Auto Apply) show one button per pack, priced from the catalog.
  const allPacks = (('packs' in featureConfig && featureConfig.packs) || [])
    .map((id: string) => paymentService.getAddOnById(id))
    .filter(Boolean) as { id: string; name: string; price: number; quantity: number; optimizationTier?: string }[];
  // Lowest price first and highlighted in the offers popup (Karthik, 27 Dec), same as the poster.
  if (triggeredByFeatureId === 'offers') allPacks.sort((a, b) => a.price - b.price);
  const isOffers = triggeredByFeatureId === 'offers';
  // Offers: one tier at a time (tabs), so the list stays short; Smart first.
  const offerTiers = (['quick', 'smart', 'deep'] as const).filter(t => allPacks.some(p => p.optimizationTier === t));
  const shownTier = offerTiers.includes(offerTier) ? offerTier : offerTiers[0];
  // Only single resumes on sale (one per plan): show every plan together, no tabs.
  const allPlans = isOffers && offerTiers.length > 1 && allPacks.every(p => p.quantity === 1);
  const packs = isOffers && !allPlans ? allPacks.filter(p => p.optimizationTier === shownTier) : allPacks;
  const TIER_TAB = { quick: { name: 'Quick', note: 'Fast keyword match · aims 80+' }, smart: { name: 'Smart', note: 'AI rewrite · aims 85+' }, deep: { name: 'Deep', note: 'Best AI, deepest rewrite · aims 90+' } } as const;
  // Sale rows show the tier's list price per resume struck through, so the total saving is visible.
  const regularPrice = (id: string) => saleUsualPrice(paymentService.getAddOnById(id)) || undefined;
  const offPercent = (was: number, now: number) => Math.round(((was - now) / was) * 100);
  const bestOff = Math.max(0, ...QUICK_SALE_ADDON_IDS.map((id) => {
    const was = regularPrice(id);
    const now = paymentService.getAddOnById(id)?.price;
    return was && now ? offPercent(was, now) : 0;
  }));

  // The headline is the offer the poster leads with (1 Smart resume), not the biggest discount in the list.
  const lead = singleSaleAddOn('smart');
  // On the last day the packs lead: 80% off Smart and Deep packs.
  const packOff = packSaleOff();
  const headlineOff = packOff ? packOff : lead ? offPercent(saleUsualPrice(lead), lead.price) : bestOff;

  const handlePurchaseFeature = async (packId?: string) => {
    if (!user) {
      if (onRequireSignIn) onRequireSignIn();
      else onShowAlert('Authentication Required', 'Please sign in to complete your purchase.', 'error', 'Sign In', () => {});
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const addOn = paymentService.getAddOnById(packId || featureConfig.addOnId);
      if (!addOn) {
        throw new Error(`${featureConfig.title} product not found.`);
      }
      const price: number = packId ? addOn.price : featureConfig.price;

      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session || !session.access_token) {
        throw new Error('No active session found. Please log in again.');
      }

      const paymentData = {
        planId: 'addon_only_purchase',
        amount: price * 100,
        currency: 'INR',
      };

      const selectedAddOns = {
        [addOn.id]: addOn.quantity,
      };

      const result = await paymentService.processPayment(
        paymentData,
        user.email,
        user.name,
        session.access_token,
        undefined, // No coupon
        0, // No wallet deduction for this direct purchase
        price * 100, // addOnsTotal
        selectedAddOns
      );

      if (result.success) {
        onShowAlert('Purchase Successful!', `Your ${packId ? addOn.name : featureConfig.title} credit has been added.`, 'success');

        if (triggeredByFeatureId) {
          // Add-on purchases have one refresh/restart path. Calling both success
          // callbacks previously restarted tools twice and could spend two credits.
          if (onAddonPurchaseSuccess) {
            await onAddonPurchaseSuccess(triggeredByFeatureId);
          }
          onClose();
        } else {
          onSubscriptionSuccess();
          navigate('/pricing');
          onClose();
        }
      } else if (!result.cancelled) {
        setError(result.error || 'Payment failed. Please try again.');
        onShowAlert('Payment Failed', result.error || 'Payment processing failed. Please try again.', 'error');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
      onShowAlert('Error', err instanceof Error ? err.message : 'An unexpected error occurred.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  // Pack views (Offers, Auto Apply) use the site's dark look; the older single-product view keeps its own.
  const packView = packs.length > 0;

  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-[60] p-3 sm:p-4 backdrop-blur-sm"
      onMouseDown={(e) => { if (packView && e.target === e.currentTarget && !isProcessing) onClose(); }}
    >
      <div className={`w-full max-w-md max-h-[95vh] overflow-y-auto rounded-2xl shadow-2xl ${
        packView ? 'border border-slate-700/60 bg-slate-900' : 'bg-white dark:bg-dark-100 dark:shadow-dark-xl'
      }`}>
        {/* Header */}
        <div className={`relative p-5 sm:p-6 ${packView ? `border-b border-slate-800 ${isOffers ? 'bg-[radial-gradient(ellipse_at_top_left,rgba(16,185,129,0.18),transparent_60%)]' : ''}` : 'bg-gradient-to-br from-blue-50 to-indigo-50 border-b border-gray-200 dark:from-dark-200 dark:to-dark-300 dark:border-dark-400'}`}>
          <button
            onClick={onClose}
            aria-label="Close"
            className={`absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full transition-colors z-10 ${
              packView ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-gray-400 hover:text-gray-600 hover:bg-white/50 dark:text-gray-500 dark:hover:text-gray-300 dark:hover:bg-dark-300/50'
            }`}
          >
            <X className="w-5 h-5" />
          </button>

          {packView && isOffers ? (
            <div className="pr-10">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
                <Sparkles className="h-3 w-3" aria-hidden="true" /> {SALE_NAME}
              </span>
              <h1 className="mt-3 leading-none">
                {!lead && !packOff && <><span className="text-sm font-bold uppercase tracking-wide text-slate-300">Up to</span>{' '}</>}
                <motion.span
                  className="inline-block bg-gradient-to-r from-emerald-300 to-cyan-300 bg-clip-text text-4xl font-extrabold text-transparent sm:text-5xl"
                  animate={reduceMotion ? undefined : { scale: [1, 1.05, 1] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                >
                  {headlineOff}% OFF
                </motion.span>
                <span className="mt-1 block text-lg font-bold text-white sm:text-xl">{packOff ? 'on Smart and Deep packs, today only' : lead ? 'on 1 Smart resume' : allPacks.length === 1 && allPacks[0].quantity === 1 ? 'on Deep resumes today' : 'on resume packs'}</span>
              </h1>
              <p className="mt-2 text-sm text-slate-400">A tailored resume for every company you apply to this placement season.</p>
              <ResumeScanDemo />
              <p className="mt-4 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{SALE_NEXT_PRICES ? 'Prices go up in' : 'Offer ends in'}</p>
              <SaleTimer />
              <p className="mt-2 text-xs font-medium text-amber-300">{SALE_NEXT_PRICES ? 'Prices go up' : 'Prices go back up'} on {SALE_PRICES_UP_LABEL}.</p>
            </div>
          ) : packView ? (
            <div className="pr-10">
              <h1 className="text-xl font-bold text-white">{'heading' in featureConfig ? featureConfig.heading : featureConfig.title}</h1>
              <p className="mt-1 text-sm text-slate-400">{'subheading' in featureConfig ? featureConfig.subheading : featureConfig.description}</p>
            </div>
          ) : (
          <div className="text-center">
            <div className="bg-gradient-to-br from-neon-cyan-500 to-neon-blue-500 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg dark:shadow-neon-cyan animate-pulse">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              Choose Your Path to Success
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              Select the option that best fits your resume optimization needs.
            </p>
          </div>
          )}
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-4">
          {error && (
            <div className={`p-4 rounded-xl border animate-fadeIn ${packView ? 'border-rose-500/40 bg-rose-500/10' : 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-500/50'}`}>
              <div className="flex items-start">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mr-3 mt-0.5" />
                <p className="text-red-700 dark:text-red-300 text-sm font-medium">{error}</p>
              </div>
            </div>
          )}

          {isOffers && !allPlans && offerTiers.length > 1 && (
            <div>
              <div role="tablist" aria-label="Choose a plan" className="grid grid-flow-col auto-cols-fr gap-1 rounded-xl bg-slate-800/70 p-1">
                {offerTiers.map(t => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={shownTier === t}
                    onClick={() => setOfferTier(t)}
                    className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                      shownTier === t ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-slate-700/60'
                    }`}
                  >
                    {TIER_TAB[t].name}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-center text-xs text-slate-400">{TIER_TAB[shownTier].note}</p>
            </div>
          )}

          {packs.length > 0 && (
            <div className="space-y-2">
              {packs.map((pack, i) => {
                const best = !allPlans && packs.length > 1 && i === (isOffers ? 0 : packs.length - 1);
                const plan = allPlans ? TIER_TAB[pack.optimizationTier as keyof typeof TIER_TAB] : null;
                const unit = isOffers ? 'resume' : 'job';
                const was = isOffers ? regularPrice(pack.id) : undefined;
                const label = plan ? `${plan.name} · 1 resume` : isOffers
                  ? `${pack.quantity} ${pack.quantity === 1 ? 'resume' : 'resumes'}`
                  : `${pack.quantity} ${pack.quantity === 1 ? 'credit' : 'credits'}`;
                // What it costs after this price ends: the next step of the offer, else the regular pack price.
                const after = isOffers ? SALE_NEXT_PRICES?.[pack.id] ?? paymentService.getAddOnById(pack.id.replace(/_sale$/, ''))?.price : undefined;
                return (
                  <motion.button
                    key={pack.id}
                    onClick={() => handlePurchaseFeature(pack.id)}
                    disabled={isProcessing}
                    initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + i * 0.08, duration: 0.35, ease: 'easeOut' }}
                    whileHover={reduceMotion ? undefined : { y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    className={`group relative w-full overflow-hidden flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                      best
                        ? 'border-emerald-400/70 bg-emerald-400/[0.08] hover:bg-emerald-400/[0.14]'
                        : 'border-slate-700 bg-slate-800/40 hover:border-emerald-400/60 hover:bg-slate-800/70'
                    }`}
                  >
                    {best && !reduceMotion && (
                      // A light sweep across the best-value pack every few seconds.
                      <motion.span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                        initial={{ left: '-40%' }}
                        animate={{ left: '140%' }}
                        transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2.5, ease: 'easeInOut' }}
                      />
                    )}
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-white sm:text-base">
                        {label}
                        {best && (
                          <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-950">{isOffers ? 'Lowest price' : 'Best value'}</span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-400">
                        {plan ? plan.note : `₹${Math.round((pack.price / pack.quantity) * 10) / 10} per ${unit}`}
                        {after && after > pack.price && <span className="text-amber-300/90"> · ₹{after} after {SALE_END_LABEL}</span>}
                      </span>
                    </span>
                    <span className="flex-none text-right">
                      {was && was > pack.price && (
                        <span className="block text-xs text-slate-500 line-through">₹{was}</span>
                      )}
                      <span className="block text-lg font-bold leading-tight text-white">₹{pack.price}</span>
                      {was && was > pack.price && (
                        <span className="block text-[11px] font-semibold text-emerald-300">{offPercent(was, pack.price)}% off · Save ₹{was - pack.price}</span>
                      )}
                    </span>
                  </motion.button>
                );
              })}
              <p className="flex items-center justify-center pt-2 text-xs text-slate-500">
                {isProcessing ? (
                  <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Opening payment...</>
                ) : (
                  'Secure payment via Razorpay · UPI, cards, netbanking'
                )}
              </p>
            </div>
          )}

          {packs.length === 0 && (
          <button
            onClick={() => handlePurchaseFeature()}
            disabled={isProcessing}
            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-300 flex items-center justify-center space-x-2 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed dark:from-neon-cyan-500 dark:to-neon-blue-500 dark:hover:from-neon-cyan-400 dark:hover:to-neon-blue-400 dark:shadow-neon-cyan transform hover:scale-105 active:scale-95"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                {featureConfig.icon}
                <span>
                  {featureConfig.title} -{' '}
                  {featureConfig.mrp && featureConfig.mrp > featureConfig.price ? (
                    <>
                      <span className="line-through">₹{featureConfig.mrp}</span>{' '}
                      <span className="font-bold">₹{featureConfig.price}</span>
                      {featureConfig.discountPercentage && (
                        <span className="ml-2 px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-bold">
                          {featureConfig.discountPercentage}% OFF
                        </span>
                      )}
                    </>
                  ) : (
                    `₹${featureConfig.price}`
                  )}
                </span>
              </>
            )}
          </button>
          )}

          {packs.length === 0 && (<>
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            or
          </div>

          <button
            onClick={onSelectCareerPlans}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-300 flex items-center justify-center space-x-2 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed dark:from-neon-purple-500 dark:to-neon-pink-500 dark:hover:from-neon-purple-400 dark:hover:to-neon-pink-400 dark:shadow-neon-purple transform hover:scale-105 active:scale-95"
          >
            <Briefcase className="w-5 h-5" />
            <span>Explore Career Plans</span>
          </button>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 dark:bg-neon-cyan-500/10 dark:border-neon-cyan-400/50">
            <div className="flex items-start space-x-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0 dark:bg-neon-cyan-400"></div>
              <div className="text-sm text-blue-800 dark:text-neon-cyan-300">
                <p className="font-medium mb-1">💡 Pro Tip</p>
                <p className="text-blue-700 dark:text-gray-300">
                  Career plans offer better value with multiple credits and unlimited features. Perfect for job seekers who need ongoing optimization.
                </p>
              </div>
            </div>
          </div>
          </>)}
        </div>
      </div>
    </div>
  );
};
