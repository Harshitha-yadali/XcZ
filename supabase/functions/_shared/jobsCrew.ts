// Jobs crew: every morning Claude finds fresh openings in India on company career sites,
// and jobs-crew turns each new one into a listing with the same extractor the admin form
// uses. The pure parts live here (tested in jobsCrew.test.ts).
import { postingKey } from './jobCheck.ts';

export type Category = 'Fresher' | 'Internship' | 'Experienced';
/** Listings added per day. Most buyers are freshers. */
export const QUOTA: Record<Category, number> = { Fresher: 6, Internship: 3, Experienced: 3 };
const CATEGORIES = Object.keys(QUOTA) as Category[];

/** Pay in rupees: per year for CTC, per month for a stipend. stated = the posting gives it. */
export interface Pay { type: 'CTC' | 'stipend'; min: number; max: number; stated: boolean }
/** readUrl: a public copy of a Workday posting to read it from; url stays the apply link. */
export interface Find { url: string; readUrl?: string; category: Category; company: string; role: string; pay?: Pay }

/** What extract-job-from-url returns (only the fields we store). */
export interface Extracted {
  package_amount?: string; package_type?: string;
  company_name?: string; company_logo_url?: string; role_title?: string; domain?: string;
  location_type?: string; city?: string; experience_required?: string; qualification?: string;
  eligible_graduation_years?: string; required_skills?: string[] | string;
  short_description?: string; full_job_description?: string; application_link?: string;
  expires_at?: string; source_url?: string; source_platform?: string;
}

// Boards that copy jobs or hide them behind a sign-in: our closed-job check cannot read
// them and Auto Apply cannot use them, so only the company's own posting is taken.
const COPY_BOARDS = /(^|\.)(linkedin\.com|naukri\.com|indeed\.(com|co\.in)|glassdoor\.(com|co\.in)|foundit\.in|instahyre\.com|wellfound\.com|internshala\.com|shine\.com|timesjobs\.com|apna\.co|freshersworld\.com|cutshort\.io|hirist\.tech|iimjobs\.com|unstop\.com)$/i;

// Workday pages are empty until a browser runs them and its data API refuses scripts, so
// a Workday job is read from a public copy of it (read_url, e.g. builtin.com) and applied
// to on Workday. ponytail: copies only; render Workday itself (e.g. Firecrawl) if copies run short.
const UNREADABLE = /(^|\.)myworkdayjobs\.com$/i;
const canRead = (url: string) => { try { return !UNREADABLE.test(new URL(url).hostname); } catch { return false; } };

export function isCompanyLink(url: string): boolean {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) && !COPY_BOARDS.test(u.hostname);
  } catch {
    return false;
  }
}

/** Same job, other link: company and role, ignoring case and spacing. */
export const roleKey = (company: string, role: string) =>
  `${company}|${role}`.toLowerCase().replace(/[^a-z0-9|]+/g, ' ').trim();

export const JOBS_SYSTEM = `You find job openings for PrimoBoost AI (primoboostai.in), a job site for job seekers in India, mostly freshers.
Use web search to find openings in India (or remote for India) that were posted in the last 3 days, or are clearly still open and new.
Rules for every opening you return:
- The url is the page of ONE job on the company's own careers site or its hiring system (Greenhouse, Lever, Ashby, SmartRecruiters, Darwinbox, Keka, Zoho Recruit, iCIMS, Oracle, SuccessFactors and the like). Never a list of jobs, never LinkedIn, Naukri, Indeed, Glassdoor, Internshala, Unstop or another job board, never a news or blog post about hiring.
- Workday (myworkdayjobs.com) pages cannot be read, so for a Workday job also give read_url: a public page with the SAME posting's full description that opens without signing in (the company's own jobs site, builtin.com, talentd.in and the like; never LinkedIn, Naukri, Indeed or Glassdoor). Same company, title and city, and the same job id when the copy shows one. No such copy: leave the job out.
- category is "Fresher" (0 to 1 year, new graduates, campus or trainee roles), "Internship" (interns, apprentices) or "Experienced" (1 year or more).
- Prefer well-known companies and roles freshers in India search for: software, data, analyst, support, sales, finance, operations, design.
- Do not return any company and role from the "already listed" list.
- pay: in rupees, "CTC" per year or "stipend" per month (internships). If the posting states the pay, give it with "stated": true. If not, estimate the usual pay for this company, role and city in India from salary sites you find (AmbitionBox, Glassdoor, Levels.fyi), as a min-max range, with "stated": false.
End your answer with one JSON array in a \`\`\`json block: [{"url": "...", "read_url": "only for Workday", "category": "Fresher", "company": "...", "role": "...", "pay": {"type": "CTC", "min": 350000, "max": 500000, "stated": false}}]. Nothing after it.`;

/** Claude's pay, if it is a believable Indian salary or stipend. */
function cleanPay(p: unknown): Pay | undefined {
  const x = p as Partial<Pay> | undefined;
  const type = x?.type === 'stipend' ? 'stipend' : x?.type === 'CTC' ? 'CTC' : null;
  const min = Math.round(Number(x?.min)), max = Math.round(Number(x?.max ?? x?.min));
  const [lo, hi] = type === 'stipend' ? [1_000, 200_000] : [100_000, 10_000_000];
  if (!type || !(min >= lo && max >= min && max <= hi)) return undefined;
  return { type, min, max, stated: x?.stated === true };
}

/** The page's own pay text as rupees ("4.5 LPA", "₹6,00,000", "25,000 per month"), or null. */
export function pagePay(amount: unknown, typeHint: unknown): { amount: number; type: 'CTC' | 'stipend' } | null {
  const s = `${amount ?? ''} ${typeHint ?? ''}`.toLowerCase();
  const n = parseFloat(String(amount ?? '').replace(/,/g, '').match(/\d+(\.\d+)?/)?.[0] ?? '');
  if (!Number.isFinite(n) || n <= 0) return null;
  if (/lpa|lakh|lac/.test(s)) return n <= 100 ? { amount: Math.round(n * 100_000), type: 'CTC' } : null;
  if (/month|stipend|\bpm\b/.test(s)) return n >= 1_000 && n <= 200_000 ? { amount: Math.round(n), type: 'stipend' } : null;
  return n >= 100_000 && n <= 10_000_000 ? { amount: Math.round(n), type: 'CTC' } : null;
}

const lakh = (n: number) => `${+(n / 100_000).toFixed(1)}`;
/** "₹3.5–5 LPA (estimated)" or "₹15,000–25,000 per month stipend (estimated)". */
export function estimateLabel(p: Pay): string {
  if (p.type === 'CTC') return `₹${p.min === p.max ? lakh(p.min) : `${lakh(p.min)}–${lakh(p.max)}`} LPA (estimated)`;
  const r = (n: number) => n.toLocaleString('en-IN');
  return `₹${p.min === p.max ? r(p.min) : `${r(p.min)}–${r(p.max)}`} per month stipend (estimated)`;
}

/** The openings in Claude's answer: the last JSON array in it, cleaned. */
export function parseFinds(text: string): Find[] {
  const blocks = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((m) => m[1]);
  const raw = blocks.length ? blocks[blocks.length - 1] : text.slice(text.indexOf('['), text.lastIndexOf(']') + 1);
  let list: unknown;
  try { list = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(list)) return [];
  return list.flatMap((x) => {
    const f = x as Partial<Find>;
    const category = CATEGORIES.find((c) => c.toLowerCase() === String(f.category ?? '').toLowerCase());
    const url = String(f.url ?? '').trim();
    if (!category || !url) return [];
    const readUrl = String((x as { read_url?: unknown }).read_url ?? '').trim() || undefined;
    return [{ url, ...(readUrl ? { readUrl } : {}), category, company: String(f.company ?? '').trim(), role: String(f.role ?? '').trim(), pay: cleanPay(f.pay) }];
  });
}

/** Company links we do not list yet, in Claude's order. Capped at twice each category's quota, since some fail. */
export function pickNew(finds: Find[], known: Set<string>): Find[] {
  const seen = new Set(known);
  const taken: Record<Category, number> = { Fresher: 0, Internship: 0, Experienced: 0 };
  return finds.filter((f) => {
    const keys = [postingKey(f.url, f.role), roleKey(f.company, f.role)].filter((k) => k && k !== '|');
    const readable = canRead(f.url) || (!!f.readUrl && isCompanyLink(f.readUrl) && canRead(f.readUrl));
    if (!isCompanyLink(f.url) || !readable || keys.some((k) => seen.has(k)) || taken[f.category] >= QUOTA[f.category] * 2) return false;
    keys.forEach((k) => seen.add(k));
    taken[f.category]++;
    return true;
  });
}

/** First real word of each name matches ("Flex Ltd" ~ "Flex"). */
const sameCompany = (a: string, b: string) => {
  const first = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').trim().split(/\s+/)[0] ?? '';
  return !b || first(a) === first(b);
};

const text = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

/** A job_listings row from the extractor's answer, or why it is not good enough to list. */
export function toListing(job: Extracted, find: Find, now: Date): { row: Record<string, unknown> } | { skip: string } {
  const company = text(job.company_name) || find.company;
  const role = text(job.role_title) || find.role;
  const full = (typeof job.full_job_description === 'string' ? job.full_job_description.trim() : '') || text(job.short_description);
  // Read from a copy: apply on the company's own posting, and the copy must be that company's.
  const link = find.readUrl ? find.url : text(job.application_link) || text(job.source_url) || find.url;
  if (!company || !role) return { skip: 'no company or role on the page' };
  if (find.readUrl && !sameCompany(company, find.company)) return { skip: 'copy page is for another company' };
  if (full.length < 200) return { skip: 'page had too little job description' };
  if (!isCompanyLink(link)) return { skip: 'apply link goes to a job board' };
  const expires = text(job.expires_at);
  if (expires && Date.parse(expires) <= now.getTime()) return { skip: 'already past its last date' };
  const where = `${text(job.location_type)} ${text(job.city)}`.toLowerCase();
  const skills = (Array.isArray(job.required_skills) ? job.required_skills : String(job.required_skills ?? '').split(','))
    .map(text).filter(Boolean).slice(0, 40);
  const short = text(job.short_description) || full.replace(/\s+/g, ' ').slice(0, 220);
  // Pay the posting states goes in the real fields; a guess only in salary_estimate, labelled.
  const stated = pagePay(job.package_amount, job.package_type)
    ?? (find.pay?.stated ? { amount: find.pay.min, type: find.pay.type } : null);
  return {
    row: {
      company_name: company,
      company_logo_url: text(job.company_logo_url) || null,
      role_title: role,
      domain: text(job.domain) || 'Other',
      location_type: where.includes('hybrid') ? 'Hybrid' : /remote|work from home|wfh/.test(where) ? 'Remote' : 'Onsite',
      location_city: text(job.city) || null,
      job_category: find.category,
      experience_required: text(job.experience_required) || (find.category === 'Experienced' ? '1+ years' : '0-1 years'),
      qualification: text(job.qualification) || 'Any graduate',
      eligible_years: text(job.eligible_graduation_years) || null,
      skills,
      short_description: short,
      full_description: full,
      description: full,
      application_link: link,
      posted_date: now.toISOString(),
      expires_at: expires && !Number.isNaN(Date.parse(expires)) ? new Date(expires).toISOString() : null,
      package_amount: stated?.amount ?? null,
      package_type: stated?.type ?? null,
      salary_estimate: !stated && find.pay ? estimateLabel(find.pay) : null,
      source_api: 'jobs_crew',
      source_platform: text(job.source_platform) || null,
      is_active: true,
    },
  };
}
