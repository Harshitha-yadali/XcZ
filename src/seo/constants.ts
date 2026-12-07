export const SITE_URL = 'https://primoboostai.in';
export const SITE_NAME = 'PrimoBoost AI';
export const DEFAULT_OG_IMAGE =
  'https://primoboostai.in/og-image.png';
export const LOGO_IMAGE =
  'https://primoboostai.in/logo-512.png';
export const DEFAULT_TITLE = 'ATS Resume Checker & AI Resume Optimizer | PrimoBoost AI';
export const DEFAULT_DESCRIPTION =
  'Check your resume against any job description, identify ATS issues, and fix them with PrimoBoost AI — built for job seekers in India.';
export const SOCIAL_PROFILES = [
  'https://instagram.com/primoboostai',
  'https://linkedin.com/company/primoboost-ai',
];

export function absoluteUrl(pathname: string): string {
  if (/^https?:\/\//.test(pathname)) return pathname;
  return `${SITE_URL}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
}
