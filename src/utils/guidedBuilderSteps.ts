// Pure step logic for the Guided Resume Builder (order, validation, draft restore).
import type { ResumeData, UserType } from '../types/resume';

export type GuidedStep =
  | 'experience_level' | 'profile' | 'objective_summary' | 'education' | 'work_experience'
  | 'projects' | 'skills' | 'certifications' | 'additional_sections' | 'review' | 'final_resume';

// Freshers and students lead with education, projects and skills; work experience
// (internships) comes later and is optional for them. The objective/summary comes
// after the main sections so "Generate with AI" has real facts to work from
// (asked first, it could only produce generic, made-up text).
const FRESHER_STEPS: GuidedStep[] = [
  'experience_level', 'profile', 'education', 'projects', 'skills', 'work_experience',
  'objective_summary', 'certifications', 'additional_sections', 'review', 'final_resume',
];
const EXPERIENCED_STEPS: GuidedStep[] = [
  'experience_level', 'profile', 'work_experience', 'skills', 'projects', 'education',
  'objective_summary', 'certifications', 'additional_sections', 'review', 'final_resume',
];

export const getGuidedSteps = (userType: UserType): GuidedStep[] =>
  userType === 'experienced' ? EXPERIENCED_STEPS : FRESHER_STEPS;

export const STEP_LABELS: Record<GuidedStep, string> = {
  experience_level: 'Experience Level',
  profile: 'Contact Info',
  objective_summary: 'Objective / Summary',
  education: 'Education',
  work_experience: 'Work Experience',
  projects: 'Projects',
  skills: 'Skills',
  certifications: 'Certifications',
  additional_sections: 'Additional Sections',
  review: 'Review',
  final_resume: 'Download',
};

export const asText = (v: unknown): string => {
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.filter(Boolean).join(' ');
  if (v && typeof v === 'object' && 'text' in v) return String((v as { text?: unknown }).text ?? '');
  return v == null ? '' : String(v);
};

const filled = (v: unknown) => asText(v).trim().length > 0;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isStepOptional = (step: GuidedStep, userType: UserType): boolean =>
  step === 'certifications' || step === 'additional_sections' ||
  (step === 'work_experience' && userType !== 'experienced') ||
  (step === 'projects' && userType === 'experienced');

/** Returns an error message for the step, or null when the user may continue. */
export const validateGuidedStep = (step: GuidedStep, r: ResumeData, userType: UserType): string | null => {
  switch (step) {
    case 'profile':
      if (!filled(r.name)) return 'Please enter your full name.';
      if (!filled(r.targetRole)) return 'Please enter the role you are applying for (for example, Java Developer).';
      if (!filled(r.email)) return 'Please enter your email address.';
      if (!EMAIL_RE.test(asText(r.email).trim())) return 'Please enter a valid email address (like name@example.com).';
      return null;
    case 'objective_summary':
      return filled(userType === 'experienced' ? r.summary : r.careerObjective)
        ? null
        : `Please write your ${userType === 'experienced' ? 'professional summary' : 'career objective'}, or use "Generate with AI".`;
    case 'education':
      return (r.education || []).some((e) => filled(e.degree) && filled(e.school) && filled(e.year))
        ? null
        : 'Add at least one education entry with degree, college/school and year.';
    case 'work_experience':
      if ((r.workExperience || []).some((w) => filled(w.role) && filled(w.company) && filled(w.year))) return null;
      return isStepOptional(step, userType) ? null : 'Add at least one job with role, company and duration.';
    case 'projects':
      if ((r.projects || []).some((p) => filled(p.title) && (p.bullets || []).some(filled))) return null;
      return isStepOptional(step, userType) ? null : 'Add at least one project with a title and one description line.';
    case 'skills':
      return (r.skills || []).some((s) => filled(s.category) && (s.list || []).some(filled))
        ? null
        : 'Add at least one skill category with one skill.';
    default:
      return null;
  }
};

const emptyResume = (): ResumeData => ({
  name: '', phone: '', email: '', linkedin: '', github: '', location: '',
  education: [], workExperience: [], projects: [], skills: [], certifications: [], additionalSections: [],
  summary: '', careerObjective: '', achievements: [],
});
export const createEmptyResume = emptyResume;

/**
 * Turns a saved draft (possibly from an older version, where AI answers were
 * stored as arrays) back into a resume whose text fields are plain strings.
 */
export const normalizeDraft = (raw: unknown): ResumeData => {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Partial<ResumeData>;
  const base = emptyResume();
  const arr = <T,>(v: T[] | undefined): T[] => (Array.isArray(v) ? v : []);
  return {
    ...base,
    ...d,
    name: asText(d.name), email: asText(d.email), phone: asText(d.phone),
    linkedin: asText(d.linkedin), github: asText(d.github), location: asText(d.location),
    summary: asText(d.summary), careerObjective: asText(d.careerObjective),
    education: arr(d.education),
    workExperience: arr(d.workExperience).map((w) => ({ ...w, bullets: arr(w.bullets).map(asText) })),
    projects: arr(d.projects).map((p) => ({ ...p, bullets: arr(p.bullets).map(asText) })),
    skills: arr(d.skills).map((s) => ({ ...s, list: arr(s.list).map(asText) })),
    certifications: arr(d.certifications),
    additionalSections: arr(d.additionalSections).map((s) => ({ ...s, bullets: arr(s.bullets).map(asText) })),
    achievements: arr(d.achievements),
  };
};

/** AI variations come back as string[][]; a summary/objective option must be one string. */
export const flattenTextOptions = (options: unknown[]): string[] =>
  options.map(asText).map((s) => s.trim()).filter(Boolean);

/** skillsList returns one skill per option; merge them into a single pickable list. */
export const mergeSkillOptions = (options: string[][]): string[][] => {
  if (options.length > 1 && options.every((o) => o.length === 1)) {
    return [Array.from(new Set(options.map((o) => asText(o[0]).trim()).filter(Boolean)))];
  }
  return options;
};

/** Adds https:// to a typed profile link (run on blur, not per keystroke). */
export const withHttps = (v: string): string => {
  const t = v.trim();
  return !t || /^https?:\/\//i.test(t) ? t : `https://${t}`;
};

/**
 * Format text to professional title case
 * Handles special cases like company names, job titles, and dates
 */
export const toTitleCase = (text: string): string => {
  if (!text) return text;
  
  // Words that should stay lowercase (unless at start)
  const lowercaseWords = ['a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'to', 'by', 'of', 'in', 'with'];
  
  // Special case mappings for tech terms and common company names
  const specialCases: { [key: string]: string } = {
    'ai': 'AI',
    'ml': 'ML',
    'api': 'API',
    'ui': 'UI',
    'ux': 'UX',
    'qa': 'QA',
    'hr': 'HR',
    'ceo': 'CEO',
    'cto': 'CTO',
    'cfo': 'CFO',
    'vp': 'VP',
    'svp': 'SVP',
    'evp': 'EVP',
    'llc': 'LLC',
    'inc': 'Inc.',
    'ltd': 'Ltd.',
    'pvt': 'Pvt.',
    'usa': 'USA',
    'uk': 'UK',
    'ios': 'iOS',
    'aws': 'AWS',
    'gcp': 'GCP',
    'sql': 'SQL',
    'css': 'CSS',
    'html': 'HTML',
    'php': 'PHP',
    'seo': 'SEO',
    'saas': 'SaaS',
    'paas': 'PaaS',
    'iaas': 'IaaS',
    'devops': 'DevOps',
    'devsecops': 'DevSecOps',
  };
  
  return text
    .split(' ')
    .map((word, index) => {
      const lowerWord = word.toLowerCase();
      
      // Check for special cases first
      if (specialCases[lowerWord]) {
        return specialCases[lowerWord];
      }
      
      // Keep lowercase words lowercase (except at start)
      if (index > 0 && lowercaseWords.includes(lowerWord)) {
        return lowerWord;
      }
      
      // Capitalize the first letter only; keep the rest as typed (B.Tech, IIT, ECE, IoT, TCS).
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
};

/**
 * Adds AI-suggested skills to what the user typed. Typed entries are often one
 * comma-separated string ("C, Python, SQL"), so split before de-duplicating
 * (case-insensitive), or the AI's "C", "Python" show up twice.
 */
export const mergeSkillLists = (existing: unknown[], added: unknown[]): string[] => {
  const seen = new Set<string>();
  return [...existing, ...added]
    .flatMap((s) => asText(s).split(','))
    .map((s) => s.trim())
    .filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()));
};
