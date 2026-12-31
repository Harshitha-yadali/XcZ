export interface PaymentPlanConfig {
  id: string;
  name: string;
  price: number;
  mrp: number;
  discountPercentage: number;
  duration: string;
  optimizations: number;
  scoreChecks: number;
  linkedinMessages: number;
  guidedBuilds: number;
  sessions: number;
  durationInHours: number;
  tag: string;
  tagColor: string;
  gradient: string;
  icon: string;
  features: string[];
  popular?: boolean;
  optimizationTier?: 'quick' | 'smart' | 'deep';
}

export const LIFETIME_PLAN_END_DATE_ISO = '9999-12-31T23:59:59.999Z';

export const resolveSubscriptionEndDateIso = (
  plan: Pick<PaymentPlanConfig, 'durationInHours'>,
  startDate: Date = new Date(),
): string => {
  const durationInHours = Number(plan.durationInHours || 0);

  if (!Number.isFinite(durationInHours) || durationInHours <= 0) {
    return LIFETIME_PLAN_END_DATE_ISO;
  }

  return new Date(startDate.getTime() + durationInHours * 60 * 60 * 1000).toISOString();
};

export interface PaymentAddOnConfig {
  id: string;
  name: string;
  price: number;
  type: 'optimization' | 'score_check' | 'guided_build' | 'linkedin_messages' | 'auto_apply';
  quantity: number;
  optimizationTier?: 'quick' | 'smart' | 'deep';
}

const jdOptimizationPaymentPlans: PaymentPlanConfig[] = [
  // Single runs, as the website's Pricing page sells them (jdOptimizationTiers size 1).
  // Without them create-order answered "Invalid plan selected" to jd_quick_1/jd_smart_1/jd_deep_1.
  ['quick', 'Quick', 1, 19, 49, 19.00, 61, 1],
  ['smart', 'Smart', 1, 49, 99, 49.00, 51, 1],
  ['deep', 'Deep', 1, 99, 199, 99.00, 50, 1],
  ['quick', 'Quick', 5, 89, 245, 17.80, 64, 5],
  ['quick', 'Quick', 10, 169, 490, 16.90, 66, 10],
  ['quick', 'Quick', 25, 399, 1225, 15.96, 67, 25],
  ['quick', 'Quick', 50, 749, 2450, 14.98, 69, 50],
  ['smart', 'Smart', 5, 239, 495, 47.80, 52, 5],
  ['smart', 'Smart', 10, 469, 990, 46.90, 53, 10],
  ['smart', 'Smart', 25, 999, 2475, 39.96, 60, 25],
  ['smart', 'Smart', 50, 1889, 4950, 37.78, 62, 50],
  ['deep', 'Deep', 5, 489, 995, 97.80, 51, 5],
  ['deep', 'Deep', 10, 899, 1990, 89.90, 55, 10],
  ['deep', 'Deep', 25, 1999, 4975, 79.96, 60, 25],
  ['deep', 'Deep', 50, 3899, 9950, 77.98, 61, 50],
].map(([tierId, tierName, size, price, mrp, perUnit, discountPercentage, credits]) => ({
  id: `jd_${tierId}_${size}`,
  name: `${tierName} ${size}`,
  price: Number(price),
  mrp: Number(mrp),
  discountPercentage: Number(discountPercentage),
  duration: 'Lifetime Access',
  optimizations: Number(credits),
  scoreChecks: 0,
  linkedinMessages: 0,
  guidedBuilds: 0,
  sessions: 0,
  tag: tierId === 'smart' ? 'Recommended' : tierId === 'deep' ? 'Premium' : 'Fastest',
  tagColor: tierId === 'smart' ? 'text-emerald-800 bg-emerald-100' : '',
  gradient: tierId === 'quick'
    ? 'from-cyan-500 to-sky-500'
    : tierId === 'smart'
      ? 'from-emerald-500 to-cyan-500'
      : 'from-violet-500 to-blue-500',
  icon: 'target',
  features: [`${size} ${tierName} ${tierId === 'quick' ? 'Scans' : 'Optimize runs'}`, `₹${Number(perUnit).toFixed(2)} per ${tierId === 'quick' ? 'scan' : 'optimization'}`],
  popular: tierId === 'smart' && size === 25,
  durationInHours: 0,
  optimizationTier: tierId as 'quick' | 'smart' | 'deep',
}));

export const paymentPlans: PaymentPlanConfig[] = [
  {
    id: 'career_boost',
    name: 'Career Boost Plan',
    price: 1999,
    mrp: 3925,
    discountPercentage: 49,
    duration: 'Lifetime Access',
    optimizations: 50,
    scoreChecks: 25,
    linkedinMessages: 0,
    guidedBuilds: 0,
    sessions: 1,
    tag: 'Premium',
    tagColor: 'text-emerald-800 bg-emerald-100',
    gradient: 'from-emerald-500 to-cyan-500',
    icon: 'zap',
    features: ['50 JD-Based Resume Optimizations', '25 Resume Score Checks', '1 Resume Review Session'],
    popular: false,
    durationInHours: 0,
  },
  {
    id: 'career_pro',
    name: 'Career Pro Plan',
    price: 2999,
    mrp: 6850,
    discountPercentage: 56,
    duration: 'Lifetime Access',
    optimizations: 100,
    scoreChecks: 50,
    linkedinMessages: 0,
    guidedBuilds: 0,
    sessions: 1,
    tag: 'Most Popular',
    tagColor: 'text-amber-800 bg-amber-100',
    gradient: 'from-amber-500 to-orange-500',
    icon: 'crown',
    features: ['100 JD-Based Resume Optimizations', '50 Resume Score Checks', '1 Resume Review Session'],
    popular: true,
    durationInHours: 0,
  },
  ...jdOptimizationPaymentPlans,
  // Legacy JD plan IDs remain server-side so pre-existing orders can still be verified.
  {
    id: 'jd_starter',
    name: 'JD Starter',
    price: 89,
    mrp: 245,
    discountPercentage: 64,
    duration: 'Lifetime Access',
    optimizations: 5,
    scoreChecks: 0,
    linkedinMessages: 0,
    guidedBuilds: 0,
    sessions: 0,
    tag: '',
    tagColor: '',
    gradient: 'from-teal-500 to-emerald-500',
    icon: 'target',
    features: ['5 JD-Based Resume Optimizations'],
    popular: false,
    durationInHours: 0,
  },
  {
    id: 'jd_basic',
    name: 'JD Basic',
    price: 169,
    mrp: 490,
    discountPercentage: 65,
    duration: 'Lifetime Access',
    optimizations: 10,
    scoreChecks: 0,
    linkedinMessages: 0,
    guidedBuilds: 0,
    sessions: 0,
    tag: '',
    tagColor: '',
    gradient: 'from-teal-500 to-emerald-500',
    icon: 'target',
    features: ['10 JD-Based Resume Optimizations'],
    popular: false,
    durationInHours: 0,
  },
  {
    id: 'jd_advanced',
    name: 'JD Advanced',
    price: 799,
    mrp: 2450,
    discountPercentage: 67,
    duration: 'Lifetime Access',
    optimizations: 50,
    scoreChecks: 0,
    linkedinMessages: 0,
    guidedBuilds: 0,
    sessions: 0,
    tag: '',
    tagColor: '',
    gradient: 'from-teal-500 to-emerald-500',
    icon: 'target',
    features: ['50 JD-Based Resume Optimizations'],
    popular: false,
    durationInHours: 0,
  },
  {
    id: 'jd_pro',
    name: 'JD Pro',
    price: 1499,
    mrp: 4900,
    discountPercentage: 69,
    duration: 'Lifetime Access',
    optimizations: 100,
    scoreChecks: 0,
    linkedinMessages: 0,
    guidedBuilds: 0,
    sessions: 0,
    tag: '',
    tagColor: '',
    gradient: 'from-teal-500 to-emerald-500',
    icon: 'target',
    features: ['100 JD-Based Resume Optimizations'],
    popular: false,
    durationInHours: 0,
  },
  {
    id: 'score_starter',
    name: 'Score Starter',
    price: 39,
    mrp: 95,
    discountPercentage: 59,
    duration: 'Lifetime Access',
    optimizations: 0,
    scoreChecks: 5,
    linkedinMessages: 0,
    guidedBuilds: 0,
    sessions: 0,
    tag: '',
    tagColor: '',
    gradient: 'from-blue-500 to-cyan-500',
    icon: 'check_circle',
    features: ['5 Resume Score Checks'],
    popular: false,
    durationInHours: 0,
  },
  {
    id: 'score_basic',
    name: 'Score Basic',
    price: 79,
    mrp: 190,
    discountPercentage: 58,
    duration: 'Lifetime Access',
    optimizations: 0,
    scoreChecks: 10,
    linkedinMessages: 0,
    guidedBuilds: 0,
    sessions: 0,
    tag: '',
    tagColor: '',
    gradient: 'from-blue-500 to-cyan-500',
    icon: 'check_circle',
    features: ['10 Resume Score Checks'],
    popular: false,
    durationInHours: 0,
  },
  {
    id: 'score_advanced',
    name: 'Score Advanced',
    price: 349,
    mrp: 950,
    discountPercentage: 63,
    duration: 'Lifetime Access',
    optimizations: 0,
    scoreChecks: 50,
    linkedinMessages: 0,
    guidedBuilds: 0,
    sessions: 0,
    tag: '',
    tagColor: '',
    gradient: 'from-blue-500 to-cyan-500',
    icon: 'check_circle',
    features: ['50 Resume Score Checks'],
    popular: false,
    durationInHours: 0,
  },
  {
    id: 'combo_starter',
    name: 'Combo Starter',
    price: 999,
    mrp: 3400,
    discountPercentage: 71,
    duration: 'Lifetime Access',
    optimizations: 50,
    scoreChecks: 50,
    linkedinMessages: 0,
    guidedBuilds: 0,
    sessions: 0,
    tag: '',
    tagColor: '',
    gradient: 'from-sky-500 to-blue-500',
    icon: 'briefcase',
    features: ['50 JD-Based Resume Optimizations', '50 Resume Score Checks'],
    popular: false,
    durationInHours: 0,
  },
  {
    id: 'combo_pro',
    name: 'Combo Pro',
    price: 1899,
    mrp: 6800,
    discountPercentage: 72,
    duration: 'Lifetime Access',
    optimizations: 100,
    scoreChecks: 100,
    linkedinMessages: 0,
    guidedBuilds: 0,
    sessions: 0,
    tag: '',
    tagColor: '',
    gradient: 'from-sky-500 to-blue-500',
    icon: 'briefcase',
    features: ['100 JD-Based Resume Optimizations', '100 Resume Score Checks'],
    popular: false,
    durationInHours: 0,
  },
];

export const paymentAddOns: PaymentAddOnConfig[] = [
  { id: 'jd_optimization_quick_5', name: 'Quick 5', price: 89, type: 'optimization', quantity: 5, optimizationTier: 'quick' },
  { id: 'jd_optimization_quick_10', name: 'Quick 10', price: 169, type: 'optimization', quantity: 10, optimizationTier: 'quick' },
  { id: 'jd_optimization_quick_25', name: 'Quick 25', price: 399, type: 'optimization', quantity: 25, optimizationTier: 'quick' },
  { id: 'jd_optimization_quick_50', name: 'Quick 50', price: 749, type: 'optimization', quantity: 50, optimizationTier: 'quick' },
  // One-week sale, half price; create-order refuses these once isQuickSaleOn() is false.
  { id: 'jd_optimization_quick_5_sale', name: 'Quick 5 (sale)', price: 45, type: 'optimization', quantity: 5, optimizationTier: 'quick' },
  { id: 'jd_optimization_quick_10_sale', name: 'Quick 10 (sale)', price: 85, type: 'optimization', quantity: 10, optimizationTier: 'quick' },
  { id: 'jd_optimization_quick_25_sale', name: 'Quick 25 (sale)', price: 199, type: 'optimization', quantity: 25, optimizationTier: 'quick' },
  { id: 'jd_optimization_quick_50_sale', name: 'Quick 50 (sale)', price: 375, type: 'optimization', quantity: 50, optimizationTier: 'quick' },
  // Smart / Deep 5 and 10 packs in the same sale (paid for by expiring Anthropic credits); still above cost after them.
  { id: 'jd_optimization_smart_5_sale', name: 'Smart 5 (sale)', price: 149, type: 'optimization', quantity: 5, optimizationTier: 'smart' },
  { id: 'jd_optimization_smart_10_sale', name: 'Smart 10 (sale)', price: 249, type: 'optimization', quantity: 10, optimizationTier: 'smart' },
  { id: 'jd_optimization_deep_5_sale', name: 'Deep 5 (sale)', price: 249, type: 'optimization', quantity: 5, optimizationTier: 'deep' },
  { id: 'jd_optimization_deep_10_sale', name: 'Deep 10 (sale)', price: 449, type: 'optimization', quantity: 10, optimizationTier: 'deep' },
  { id: 'jd_optimization_smart_5', name: 'Smart 5', price: 239, type: 'optimization', quantity: 5, optimizationTier: 'smart' },
  { id: 'jd_optimization_smart_10', name: 'Smart 10', price: 469, type: 'optimization', quantity: 10, optimizationTier: 'smart' },
  { id: 'jd_optimization_smart_25', name: 'Smart 25', price: 999, type: 'optimization', quantity: 25, optimizationTier: 'smart' },
  { id: 'jd_optimization_smart_50', name: 'Smart 50', price: 1889, type: 'optimization', quantity: 50, optimizationTier: 'smart' },
  { id: 'jd_optimization_deep_5', name: 'Deep 5', price: 489, type: 'optimization', quantity: 5, optimizationTier: 'deep' },
  { id: 'jd_optimization_deep_10', name: 'Deep 10', price: 899, type: 'optimization', quantity: 10, optimizationTier: 'deep' },
  { id: 'jd_optimization_deep_25', name: 'Deep 25', price: 1999, type: 'optimization', quantity: 25, optimizationTier: 'deep' },
  { id: 'jd_optimization_deep_50', name: 'Deep 50', price: 3899, type: 'optimization', quantity: 50, optimizationTier: 'deep' },
  // Legacy products retained for pending orders created by older clients.
  { id: 'jd_optimization_quick', name: 'Quick Scan', price: 19, type: 'optimization', quantity: 1, optimizationTier: 'quick' },
  { id: 'jd_optimization_smart', name: 'Smart Optimize', price: 49, type: 'optimization', quantity: 1, optimizationTier: 'smart' },  { id: 'jd_optimization_deep', name: 'Deep Optimize', price: 99, type: 'optimization', quantity: 1, optimizationTier: 'deep' },
  { id: 'jd_optimization_single_purchase', name: 'JD-Based Optimization (1 Use)', price: 19, type: 'optimization', quantity: 1, optimizationTier: 'quick' },
  { id: 'resume_score_check_single_purchase', name: 'Resume Score Check (1 Use)', price: 9, type: 'score_check', quantity: 1 },
  { id: 'guided_resume_build_single_purchase', name: 'Guided Resume Build (1 Use)', price: 99, type: 'guided_build', quantity: 1 },
  { id: 'linkedin_messages_50_purchase', name: 'LinkedIn Messages (50 Uses)', price: 29, type: 'linkedin_messages', quantity: 50 },
  // Auto Apply: we fill and send the application. Smart Apply stays on Quick credits.
  // Keep in step with src/services/paymentService.ts addOns.
  { id: 'auto_apply_1', name: 'Auto Apply 1', price: 29, type: 'auto_apply', quantity: 1 },
  { id: 'auto_apply_5', name: 'Auto Apply 5', price: 129, type: 'auto_apply', quantity: 5 },
  { id: 'auto_apply_10', name: 'Auto Apply 10', price: 239, type: 'auto_apply', quantity: 10 },
  { id: 'auto_apply_25', name: 'Auto Apply 25', price: 549, type: 'auto_apply', quantity: 25 },
  // Single-resume Claude Sale (expiring Anthropic credits pay the AI cost); price set by the live offer.
  // Last, so price-based lookups (checkout reminder) find the regular product first.
  { id: 'jd_optimization_smart_1_sale', name: 'Smart Optimize (sale)', price: 39, type: 'optimization', quantity: 1, optimizationTier: 'smart' },
  { id: 'jd_optimization_deep_1_sale', name: 'Deep Optimize (sale)', price: 59, type: 'optimization', quantity: 1, optimizationTier: 'deep' },
  // Santa lucky gift (Christmas Week): each signed-in user draws one in open_santa_gift(); create-order
  // sells it only to that user, once. Not in the frontend catalog, so no pricing page lists them.
  { id: 'santa_score_check', name: 'Santa gift: Resume Score Check', price: 1, type: 'score_check', quantity: 1 },
  { id: 'santa_quick', name: 'Santa gift: Quick Optimize', price: 9, type: 'optimization', quantity: 1, optimizationTier: 'quick' },
  { id: 'santa_deep_39', name: 'Santa gift: Deep Optimize', price: 39, type: 'optimization', quantity: 1, optimizationTier: 'deep' },
  { id: 'santa_deep_29', name: 'Santa gift: Deep Optimize', price: 29, type: 'optimization', quantity: 1, optimizationTier: 'deep' },
];

/** The prizes open_santa_gift() can draw (same keys as the SQL), with what each one sells and its list price. */
export const SANTA_GIFTS: Record<string, { addOnId: string; label: string; was: number }> = {
  score_1: { addOnId: 'santa_score_check', label: 'Resume Score Check', was: 9 },
  quick_9: { addOnId: 'santa_quick', label: 'Quick resume optimize', was: 49 },
  deep_39: { addOnId: 'santa_deep_39', label: 'Deep resume optimize', was: 199 },
  deep_29: { addOnId: 'santa_deep_29', label: 'Deep resume optimize', was: 199 },
};
export const SANTA_ADDON_IDS = Object.values(SANTA_GIFTS).map((g) => g.addOnId);

export const findSubscriptionPlan = (planId?: string | null): PaymentPlanConfig | undefined =>
  paymentPlans.find((plan) => plan.id === planId);

// Quick Scan's listed price per resume (its packs' MRP is this times the size); offers show savings against it.
export const QUICK_LIST_PRICE = 49;

// Per-resume list price by tier (pack MRP = this × size); sale rows show savings against it.
export const TIER_LIST_PRICE: Record<string, number> = { quick: QUICK_LIST_PRICE, smart: 99, deep: 199 };

export const findPaymentAddOn = (addOnId?: string | null): PaymentAddOnConfig | undefined =>
  paymentAddOns.find((addOn) => addOn.id === addOnId);

// The packs a sale can discount. Which of them are on sale, at what price and until when
// comes from the live offer (applyLiveOffer); create-order refuses any that is not.
export const ALL_SALE_ADDON_IDS = [
  'jd_optimization_quick_5_sale',
  'jd_optimization_quick_10_sale',
  'jd_optimization_quick_25_sale',
  'jd_optimization_quick_50_sale',
  'jd_optimization_smart_5_sale',
  'jd_optimization_smart_10_sale',
  'jd_optimization_deep_5_sale',
  'jd_optimization_deep_10_sale',
  'jd_optimization_smart_1_sale',
  'jd_optimization_deep_1_sale',
];

/** The list price a sale item is shown against: list price per resume × size (Karthik, 2026-12-18). */
export const saleUsualPrice = (addOn?: PaymentAddOnConfig): number => {
  if (!addOn) return 0;
  return addOn.quantity * (TIER_LIST_PRICE[addOn.optimizationTier ?? 'quick'] ?? 0);
};

export interface LiveOffer { name: string; ends_at: string; prices: Record<string, number> }

// Master switch: no offers anywhere (Karthik, 2026-12-11) except the ones he asks for. Now his
// Year-End Offer, 27-31 Dec 2026. After this time the site and create-order ignore the offers table again.
export const OFFERS_UNTIL_ISO = '2026-12-31T23:59:59+05:30';
export const offersAllowed = (now: Date = new Date()): boolean => now.getTime() <= Date.parse(OFFERS_UNTIL_ISO);
export const OFFERS_ON: boolean = offersAllowed();

// The Year-End Offer: the price goes up at each step (Karthik, 27 Dec). Same steps as the rows in the offers
// table, so the site can show the price at once, before asking, and say what it goes up to.
// The 5-pack must stay cheaper per resume than the single, or nobody has a reason to buy it.
const YEAR_END_NAME = 'Year-End Offer';
const yearEndStep = (ends_at: string, smart1: number, deep1: number, smart5: number, quick10: number, packs: Record<string, number> = {}): LiveOffer => ({
  name: YEAR_END_NAME,
  ends_at,
  prices: {
    jd_optimization_smart_1_sale: smart1,
    jd_optimization_deep_1_sale: deep1,
    jd_optimization_smart_5_sale: smart5,
    jd_optimization_quick_10_sale: quick10,
    ...packs,
  },
});
export const YEAR_END_STEPS: LiveOffer[] = [
  yearEndStep('2026-12-28T23:59:59+05:30', 19, 39, 79, 29),
  yearEndStep('2026-12-30T23:59:59+05:30', 29, 49, 119, 39),
  // Last day only (Karthik, 31 Dec): packs 80% off the list price. Quick 10 was already lower, so it stays.
  yearEndStep(OFFERS_UNTIL_ISO, 39, 59, 99, 49, {
    jd_optimization_smart_10_sale: 198,
    jd_optimization_deep_5_sale: 199,
    jd_optimization_deep_10_sale: 398,
    jd_optimization_quick_25_sale: 245,
    jd_optimization_quick_50_sale: 490,
  }),
];
/** The step on sale at a time (the last one once all are over). */
export const yearEndOffer = (now: number = Date.now()): LiveOffer =>
  YEAR_END_STEPS.find((s) => now <= Date.parse(s.ends_at)) ?? YEAR_END_STEPS[YEAR_END_STEPS.length - 1];
/** The prices that follow an offer when it ends, or null when the sale just ends. */
export const nextOfferPrices = (o: LiveOffer): Record<string, number> | null =>
  o.name === YEAR_END_NAME ? YEAR_END_STEPS.find((s) => Date.parse(s.ends_at) > Date.parse(o.ends_at))?.prices ?? null : null;

// Default sale, used when no CEO-crew offer is live: Placement Season Sale, stopped a day early.
export const QUICK_SALE_ENDS_ISO = '2026-12-10T23:59:59+05:30';
const DEFAULT_SALE: LiveOffer = {
  name: 'Placement Season Sale',
  ends_at: QUICK_SALE_ENDS_ISO,
  // Packs only: single-resume sale items appear only when a live offer prices them.
  prices: Object.fromEntries(ALL_SALE_ADDON_IDS.filter((id) => !id.endsWith('_1_sale')).map((id) => [id, findPaymentAddOn(id)!.price])),
};

// Live bindings: importers always read the current offer.
export let SALE_NAME = DEFAULT_SALE.name;
export let SALE_END_LABEL = '10 Dec';
export let SALE_PRICES_UP_LABEL = '11 Dec';
/** What each sale item costs after SALE_END_LABEL while the sale goes on; null when the sale ends then. */
export let SALE_NEXT_PRICES: Record<string, number> | null = null;
export let QUICK_SALE_ADDON_IDS = Object.keys(DEFAULT_SALE.prices);
let saleEndsMs = Date.parse(QUICK_SALE_ENDS_ISO);
export const saleEndsAt = () => saleEndsMs;
export const isQuickSaleOn = (now: Date = new Date()) => now.getTime() <= saleEndsMs;

export const istDay = (ms: number) => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });

/** "tonight", "tomorrow night" or the date, for a price that ends just before midnight IST. */
export const untilWords = (endMs: number, now: number = Date.now()): string =>
  istDay(endMs) === istDay(now) ? 'tonight' : istDay(endMs) === istDay(now + 86400_000) ? 'tomorrow night' : istDay(endMs);

/** Point the sale at the live offer (the active_offer() RPC), or back to the default sale with null. */
export function applyLiveOffer(offer: LiveOffer | null) {
  const o = offer ?? DEFAULT_SALE;
  for (const id of ALL_SALE_ADDON_IDS) {
    const addOn = findPaymentAddOn(id);
    if (addOn && o.prices[id] > 0) addOn.price = o.prices[id];
  }
  QUICK_SALE_ADDON_IDS = ALL_SALE_ADDON_IDS.filter((id) => o.prices[id] > 0);
  saleEndsMs = Date.parse(o.ends_at);
  SALE_NAME = o.name;
  SALE_NEXT_PRICES = nextOfferPrices(o);
  SALE_END_LABEL = istDay(saleEndsMs);
  SALE_PRICES_UP_LABEL = istDay(saleEndsMs + 1000);
}

/** Percent off the list price on the Smart and Deep packs, or null unless all four are on sale at that discount or better. */
export const packSaleOff = (now: Date = new Date()): number | null => {
  const ids = ['smart_5', 'smart_10', 'deep_5', 'deep_10'].map((x) => `jd_optimization_${x}_sale`);
  if (!isQuickSaleOn(now) || !ids.every((id) => QUICK_SALE_ADDON_IDS.includes(id))) return null;
  return Math.min(...ids.map((id) => {
    const item = findPaymentAddOn(id)!;
    return Math.round((1 - item.price / saleUsualPrice(item)) * 100);
  }));
};

/** The live single-resume sale item for a tier, or null when it is not on sale. */
export const singleSaleAddOn = (tier: string, now: Date = new Date()): PaymentAddOnConfig | null => {
  const id = `jd_optimization_${tier}_1_sale`;
  return isQuickSaleOn(now) && QUICK_SALE_ADDON_IDS.includes(id) ? findPaymentAddOn(id) ?? null : null;
};

export const getAddOnBundleCount = (
  addOn: PaymentAddOnConfig,
  requestedQuantity: number,
): number => {
  const safeRequestedQuantity = Number(requestedQuantity || 0);
  const bundleSize = Math.max(1, Number(addOn.quantity || 1));
  if (
    !Number.isInteger(safeRequestedQuantity) ||
    safeRequestedQuantity <= 0 ||
    safeRequestedQuantity % bundleSize !== 0
  ) {
    return 0;
  }

  return safeRequestedQuantity / bundleSize;
};

export const calculateSelectedAddOnsTotal = (
  selectedAddOns: Record<string, number> | undefined | null,
): number => {
  if (!selectedAddOns) {
    return 0;
  }

  return Object.entries(selectedAddOns).reduce((sum, [addOnId, requestedQuantity]) => {
    const addOn = findPaymentAddOn(addOnId);
    if (!addOn) {
      return sum;
    }

    return sum + getAddOnBundleCount(addOn, requestedQuantity) * addOn.price * 100;
  }, 0);
};
