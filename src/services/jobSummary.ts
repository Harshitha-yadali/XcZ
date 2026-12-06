// An original, plain-language summary of a job, built only from the job's own
// structured fields (no AI). Shown above the copied description on the job page
// and used for the page's meta description.
import type { JobListing } from '../types/jobs';
import { canAutoApply } from '../../supabase/functions/_shared/applyForm';
import { extractJDKeywords } from './jdScoringEngine';

export type ApplyKind = 'auto' | 'smart' | 'manual';

export interface JobSummary {
  isFresher: boolean;
  /** Label/value rows: who can apply, where, pay. Missing fields are left out. */
  facts: { label: string; value: string }[];
  skills: string[];
  /** True when skills were read from the description rather than the job's skill tags. */
  skillsFromDescription: boolean;
  apply: { kind: ApplyKind; label: string; detail: string };
  tips: string[];
  metaDescription: string;
}

const EMPTY = /^(null|undefined|nan|n\/a|na|-|none)$/i;

/** A field as display text, or '' for anything empty or junk. */
const text = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  const s = String(value).replace(/\s+/g, ' ').trim();
  return EMPTY.test(s) ? '' : s;
};

/** Same split the job page and card use for eligible_years. */
export function eligibleYearTokens(raw: JobListing['eligible_years']): string[] {
  if (!raw) return [];
  const tokens = Array.isArray(raw)
    ? raw
    : /[,|/]/.test(raw) ? raw.split(/[,|/]/) : raw.split(/\s+/);
  return tokens.map(text).filter((v, i, arr) => v.length > 0 && arr.indexOf(v) === i);
}

export function formatPackage(job: Pick<JobListing, 'package_amount' | 'package_type' | 'package_currency'>): string {
  const amount = Number(job.package_amount);
  if (!Number.isFinite(amount) || amount <= 0) return '';
  const currency = text(job.package_currency).toUpperCase();
  const sym = !currency || currency === 'INR' ? '₹' : `${currency} `;
  const type = text(job.package_type).toLowerCase();
  if (type === 'ctc') return `${sym}${+(amount / 100000).toFixed(1)} LPA (CTC)`;
  if (type === 'stipend') return `${sym}${amount.toLocaleString('en-IN')} per month (stipend)`;
  if (type === 'hourly') return `${sym}${amount.toLocaleString('en-IN')} per hour`;
  return `${sym}${amount.toLocaleString('en-IN')}`;
}

function detectFresher(job: JobListing): boolean {
  if (job.job_category === 'Experienced') return false;
  if (job.job_category === 'Fresher' || job.job_category === 'Internship') return true;
  const exp = text(job.experience_required).toLowerCase();
  if (/fresher|entry|intern|graduate|no experience/.test(exp)) return true;
  const min = exp.match(/\d+(\.\d+)?/);
  if (min) return Number(min[0]) < 1;
  // ponytail: no category and no years given; assume fresher (our main audience). Add a field if this misfires.
  return true;
}

const stripHtml = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ');

function pickSkills(job: JobListing): { skills: string[]; fromDescription: boolean } {
  const tagged = (job.skills || []).map(text).filter(Boolean);
  if (tagged.length > 0) return { skills: [...new Set(tagged)].slice(0, 8), fromDescription: false };
  const body = stripHtml(text(job.full_description) || text(job.description));
  if (!body) return { skills: [], fromDescription: false };
  const { hard, tools } = extractJDKeywords(body);
  const seen = new Set<string>();
  const skills = [...hard, ...tools].filter((s) => {
    const k = s.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return { skills: skills.slice(0, 8), fromDescription: skills.length > 0 };
}

function applyMethod(job: JobListing, autoApplyEnabled: boolean): JobSummary['apply'] {
  if (!autoApplyEnabled) {
    return {
      kind: 'manual',
      label: 'Apply on the company site',
      detail: 'Tap Apply Now, then either open the company form directly or first tailor your resume to this job with our optimizer.',
    };
  }
  // Same rule as JobCard: Auto Apply only where the runner test-filled this job.
  if (canAutoApply(text(job.application_link)) && job.apply_check === 'works') {
    return {
      kind: 'auto',
      label: 'Auto Apply available',
      detail: 'We tailor your resume to this job and submit the application on the company site for you.',
    };
  }
  return {
    kind: 'smart',
    label: 'Smart Apply',
    detail: 'We tailor your resume to this job; you submit it yourself on the company site.',
  };
}

function buildTips(job: JobListing, isFresher: boolean, batches: string[], skills: string[]): string[] {
  const top = skills.slice(0, 3).join(', ');
  const qualification = text(job.qualification);
  const experience = text(job.experience_required);
  const tips: string[] = [];
  if (isFresher) {
    tips.push(top
      ? `Put your projects and internships near the top and name the tools you used in each, especially ${top}. For a fresher role they count as your experience.`
      : 'Put your projects and internships near the top and name the tools you used in each. For a fresher role they count as your experience.');
    if (batches.length > 0) tips.push(`Write your graduation year clearly on your resume. This role is open to the ${batches.join(' / ')} batch, and companies often filter by batch first.`);
    else if (qualification) tips.push(`Check that your degree matches what is asked (${qualification}) and show it in your education section.`);
    if (job.has_aptitude_test || job.has_coding_test) tips.push('The hiring process includes a test round, so practise timed aptitude and coding questions before you apply.');
    else tips.push('Keep your resume to one page and use the same job title words as this listing so screening software finds them.');
  } else {
    tips.push('Start each recent role with a result you can measure (numbers, scale, time or money saved) instead of a list of duties.');
    tips.push(top
      ? `Show hands-on work with ${top}${experience ? ` that adds up to the ${experience} asked for` : ''}, and say which project or role each skill comes from.`
      : `Make your total relevant experience easy to spot${experience ? `; this role asks for ${experience}` : ''}.`);
    if (job.has_technical_interview) tips.push('There is a technical interview, so be ready to walk through one recent project from problem to result.');
    else tips.push('Mention your notice period and current location on your resume; recruiters ask about both first.');
  }
  return tips.slice(0, 3);
}

export function buildJobSummary(job: JobListing, opts: { autoApplyEnabled?: boolean } = {}): JobSummary {
  const batches = eligibleYearTokens(job.eligible_years);
  const isFresher = detectFresher(job);
  // "Fresher" as the experience value adds nothing next to the "Freshers" label.
  const experience = /fresher/i.test(text(job.experience_required)) ? '' : text(job.experience_required);
  const qualification = text(job.qualification);
  const city = text(job.location_city);
  const mode = text(job.location_type);
  const pay = formatPackage(job) || text(job.salary_estimate);
  const { skills, fromDescription } = pickSkills(job);

  const facts: JobSummary['facts'] = [];
  const who = isFresher ? (job.job_category === 'Internship' ? 'Students and freshers (internship)' : 'Freshers') : 'Experienced candidates';
  facts.push({ label: 'Who can apply', value: experience ? `${who}, ${experience}` : who });
  if (batches.length > 0) facts.push({ label: 'Eligible batches', value: batches.join(', ') });
  if (qualification) facts.push({ label: 'Qualification', value: qualification });
  const where = [city, mode].filter(Boolean).join(' · ');
  if (where) facts.push({ label: 'Location', value: where });
  if (pay) facts.push({ label: 'Package', value: pay });

  const role = text(job.role_title) || 'Job';
  const company = text(job.company_name);
  const meta = [
    `${role}${company ? ` at ${company}` : ''}${city ? ` in ${city}` : ''}${mode ? ` (${mode})` : ''}.`,
    `Open to ${who.toLowerCase()}${experience ? ` with ${experience}${/experience/i.test(experience) ? '' : ' experience'}` : ''}${batches.length ? `, ${batches.join('/')} batch` : ''}.`,
    pay ? `Package: ${pay}.` : '',
    skills.length ? `Key skills: ${skills.slice(0, 4).join(', ')}.` : '',
    'See who can apply and how to apply on PrimoBoost AI.',
  ].filter(Boolean).join(' ');

  return {
    isFresher,
    facts,
    skills,
    skillsFromDescription: fromDescription,
    apply: applyMethod(job, opts.autoApplyEnabled ?? false),
    tips: buildTips(job, isFresher, batches, skills),
    metaDescription: meta,
  };
}
