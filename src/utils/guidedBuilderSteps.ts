// Pure step logic for the Guided Resume Builder (order, validation, draft restore).
import type { ResumeData, UserType } from '../types/resume';

export type GuidedStep =
  | 'experience_level' | 'profile' | 'objective_summary' | 'education' | 'work_experience'
  | 'projects' | 'skills' | 'certifications' | 'additional_sections' | 'review' | 'final_resume';

// Freshers and students lead with education, projects and skills; work experience
// (internships) comes later and is optional for them.
const FRESHER_STEPS: GuidedStep[] = [
  'experience_level', 'profile', 'objective_summary', 'education', 'projects', 'skills',
  'work_experience', 'certifications', 'additional_sections', 'review', 'final_resume',
];
const EXPERIENCED_STEPS: GuidedStep[] = [
  'experience_level', 'profile', 'objective_summary', 'work_experience', 'skills', 'projects',
  'education', 'certifications', 'additional_sections', 'review', 'final_resume',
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
