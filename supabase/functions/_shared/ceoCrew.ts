// CEO crew: once a week Claude reads the numbers, the crews' reports and this week's
// offers on the web, then decides. Its offer goes live by itself only if checkOffer()
// finds no broken rule; feature priority, ads split and mail content are advice.
import { ALL_SALE_ADDON_IDS, findPaymentAddOn, QUICK_SALE_ENDS_ISO } from './paymentCatalog.ts';
import { COMPANY } from './growthCrew.ts';

const DAY_MS = 86400 * 1000;
export const RULES = {
  maxDays: 7, // an offer runs at most 7 days
  minShareOfRegular: 0.5, // at most 50% off the regular pack
  costMultiple: 3, // price per resume at least 3x the AI cost per resume
  minPerResumeInr: 5,
  restDays: 7, // at least 7 days at regular prices between offers, so "prices go back up" is true
};

export interface ProposedOffer { name: string; start_date: string; end_date: string; prices: Record<string, number> }
export interface PastOffer { starts_at: string; ends_at: string }
/** The sale that ran before the crew existed. */
export const DEFAULT_SALE_PAST: PastOffer = { starts_at: '2026-12-02T00:00:00+05:30', ends_at: QUICK_SALE_ENDS_ISO };

const regularOf = (saleId: string) => findPaymentAddOn(saleId.replace(/_sale$/, ''));

/** Lowest price allowed for a sale pack. */
export function floorPrice(saleId: string, costPerResumeInr: number): number {
  const regular = regularOf(saleId)!;
  const perResume = Math.max(RULES.minPerResumeInr, RULES.costMultiple * costPerResumeInr);
  return Math.ceil(Math.max(regular.price * RULES.minShareOfRegular, regular.quantity * perResume));
}

/** IST dates to instants: start of the start day (not before now), end of the end day. */
export function offerWindow(o: ProposedOffer, now: Date) {
  const starts = Math.max(now.getTime(), Date.parse(`${o.start_date}T00:00:00+05:30`));
  const ends = Date.parse(`${o.end_date}T23:59:59+05:30`);
  return { starts, ends };
}

/** Every rule the offer breaks; empty means it may go live. */
export function checkOffer(o: ProposedOffer, now: Date, last: PastOffer, costPerResumeInr: number): string[] {
  const broken: string[] = [];
  if (!/^[A-Za-z0-9 '&-]{3,40}$/.test(o.name ?? '')) broken.push('name must be 3-40 plain letters/digits');
  const { starts, ends } = offerWindow(o, now);
  if (Number.isNaN(starts) || Number.isNaN(ends)) return [...broken, 'dates must be YYYY-MM-DD'];
  if (ends <= starts) broken.push('ends before it starts');
  if (ends - starts > RULES.maxDays * DAY_MS) broken.push(`longer than ${RULES.maxDays} days`);
  if (starts > now.getTime() + 7 * DAY_MS) broken.push('starts more than 7 days from now');
  if (starts < Date.parse(last.ends_at) + RULES.restDays * DAY_MS) broken.push(`less than ${RULES.restDays} days at regular prices since the last offer`);
  const ids = Object.keys(o.prices ?? {});
  if (!ids.length) broken.push('no packs');
  for (const id of ids) {
    const price = o.prices[id];
    if (!ALL_SALE_ADDON_IDS.includes(id)) { broken.push(`${id} is not a sale pack`); continue; }
    if (!Number.isInteger(price)) broken.push(`${id}: price must be whole rupees`);
    else if (price >= regularOf(id)!.price) broken.push(`${id}: ₹${price} is not below the regular ₹${regularOf(id)!.price}`);
    else if (price < floorPrice(id, costPerResumeInr)) broken.push(`${id}: ₹${price} is below the floor ₹${floorPrice(id, costPerResumeInr)}`);
  }
  return broken;
}

/** The pack table and limits Claude must price within. */
export function priceTable(costPerResumeInr: number): string {
  return ALL_SALE_ADDON_IDS.map((id) => {
    const r = regularOf(id)!;
    return `  ${id}: ${r.quantity} ${r.optimizationTier} resumes, regular ₹${r.price}, lowest allowed ₹${floorPrice(id, costPerResumeInr)}`;
  }).join('\n');
}

export const CEO_SYSTEM = `${COMPANY}
Exception to "you only advise": you are the CEO. Your offer decision goes live by itself if it passes the safety rules checked in code; everything else you decide is sent to Karthik as advice.
Each week:
1. Use web search to see what offers are trending in India this week: competitors (Jobscan, Resume Worded, Rezi, Enhancv, Naukri, Hirist, Unstop, any new ones), festival or season sales (placement season, Christmas, New Year, Republic Day), and what freshers are buying. Cite what you found.
2. Decide the offer: run one or not. An offer is a price for some of the sale packs, for up to 7 days. Price within the limits given; a smaller discount that still sells beats a big one. No offer is a fine answer when numbers or timing say so.
3. Decide: the one feature to build next (and why, from numbers or competitors), how to split the ₹3,000/month ads budget, and the subject and 3-line body of this week's marketing mail.
Write Karthik's note (max 350 words), then end with exactly one JSON block:
\`\`\`json
{"offer": null}
\`\`\`
or
\`\`\`json
{"offer": {"name": "Christmas Sale", "start_date": "YYYY-MM-DD", "end_date": "YYYY-MM-DD", "prices": {"<sale pack id>": <whole rupees>}}}
\`\`\``;

/** The JSON block at the end of Claude's note. */
export function parseDecision(text: string): { note: string; offer: ProposedOffer | null } {
  const m = [...text.matchAll(/```json\s*([\s\S]*?)```/g)].pop();
  if (!m) throw new Error('CEO note has no JSON decision');
  return { note: text.slice(0, m.index).trim(), offer: JSON.parse(m[1]).offer ?? null };
}
