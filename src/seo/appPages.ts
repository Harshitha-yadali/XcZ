/**
 * Head + a short static summary for app pages that cannot be rendered at build
 * time (they need sign-in, Supabase or the browser). scripts/prerender.mjs writes
 * one static HTML file per entry, so crawlers and AI bots that do not run
 * JavaScript get the right title, description, canonical and an H1 instead of
 * the homepage shell. Real visitors get the full app as soon as JS loads.
 *
 * title/description are copied from each page's own <Seo> (keep them in step).
 */
export interface AppPageSeo {
  title: string;
  description: string;
  h1: string;
  intro: string;
  links: { label: string; path: string }[];
}

const TOOLS = [
  { label: 'ATS resume score checker', path: '/score-checker' },
  { label: 'JD-based resume optimizer', path: '/optimizer' },
  { label: 'Latest jobs with Auto Apply', path: '/jobs' },
  { label: 'Pricing', path: '/pricing' },
  { label: 'Career blog', path: '/blog' },
];

export const APP_PAGES: Record<string, AppPageSeo> = {
  '/optimizer': {
    title: 'JD-Based Resume Optimizer - Tailor Resume to Job Description',
    description: 'Optimize your resume for any job description with AI-powered JD-based resume optimization. Get ATS-friendly, keyword-matched resumes tailored to specific roles. Increase your interview callback rate.',
    h1: 'Tailor your resume to any job description',
    intro: 'Paste a job description and upload your resume. PrimoBoost AI rewrites it to match the role, adds the keywords recruiters and ATS software look for, and shows your ATS score before and after. Quick Scan ₹19, Smart Optimize ₹49, Deep Optimize ₹99.',
    links: TOOLS,
  },
  '/score-checker': {
    title: 'ATS Resume Score Checker - Resume Analysis & ATS Compatibility Test',
    description: 'Check your resume ATS score against 30 deterministic, evidence-backed checks. Get detailed keyword analysis, formatting validation, and actionable improvement suggestions.',
    h1: 'Check your resume ATS score against a job',
    intro: 'Upload your resume and a job description. You get an ATS score, the missing keywords, formatting problems and what to fix first. Your first check is free, then ₹9 per check.',
    links: TOOLS,
  },
  '/jobs': {
    title: 'Latest Jobs - Fresher & Experienced Openings at Top Companies',
    description: 'Browse latest job openings at Google, TCS, Infosys, Wipro, Amazon & more top companies in India. Find fresher jobs, experienced roles, remote positions. Apply directly or use AI-powered auto-apply on PrimoBoost AI.',
    h1: 'Latest jobs for freshers and experienced candidates in India',
    intro: 'New openings are added every day and closed listings are removed. Filter by role, location, work type and experience. Auto Apply tailors your resume to the job, fills the form and sends it for you; where a company site does not allow that, Smart Apply gives you the tailored resume to submit yourself.',
    links: TOOLS,
  },
  '/pricing': {
    title: 'Pricing - ATS Score Check, Resume Optimizer & Auto Apply',
    description: 'Resume score check ₹9, JD resume optimization from ₹19, Auto Apply ₹29 per job. Pay per use or buy packs for a lower price per use.',
    h1: 'PrimoBoost AI pricing',
    intro: 'Your first resume score check is free, then ₹9 per check. JD resume optimization: Quick ₹19, Smart ₹49, Deep ₹99 per job. Auto Apply: ₹29 for 1 job, ₹129 for 5, ₹239 for 10, ₹549 for 25. Smart Apply uses one Quick credit. Mock interviews are free.',
    links: TOOLS,
  },
  '/blog': {
    title: 'Blog - Career Tips, Resume Advice & Interview Guides',
    description: 'Read expert articles on resume building, ATS optimization, interview preparation, and career growth. Stay updated with the latest job market insights.',
    h1: 'PrimoBoost AI career blog',
    intro: 'Guides on writing an ATS-friendly resume, tailoring it to a job description, preparing for interviews and finding your first job in India.',
    links: TOOLS,
  },
  '/mock-interview': {
    title: 'AI Mock Interview - Practice with AI Interviewer',
    description: 'Practice interviews with our AI-powered mock interview system. Get real-time feedback, scoring, and improvement suggestions for technical and behavioral interviews.',
    h1: 'Practice interviews with an AI interviewer',
    intro: 'Pick a role, answer questions out loud and get a score with feedback on each answer. Mock interviews are free.',
    links: TOOLS,
  },
  '/linkedin-optimizer': {
    title: 'LinkedIn Profile Optimizer - Free LinkedIn Score & AI Rewrite',
    description: 'Upload your LinkedIn PDF and get a free LinkedIn profile score with the top fixes, then rewrite your headline, About, experience and skills for your target role.',
    h1: 'Free LinkedIn profile score and AI rewrite',
    intro: 'Upload your LinkedIn profile PDF to get a free score, the fixes that matter and a sample headline. The full rewrite uses 1 Quick credit.',
    links: TOOLS,
  },
  '/about': {
    title: 'About Us',
    description: 'Learn about PrimoBoost AI — the AI-powered resume optimization platform used by 30,000+ job seekers in India to prepare stronger applications.',
    h1: 'About PrimoBoost AI',
    intro: 'PrimoBoost AI helps job seekers in India, mostly freshers, get shortlisted: ATS resume checks, resumes tailored to each job, daily job listings and Auto Apply.',
    links: TOOLS,
  },
  '/contact': {
    title: 'Contact Us',
    description: "Get in touch with the PrimoBoost AI team. We're here to help with resume optimization, ATS scoring, and career growth.",
    h1: 'Contact PrimoBoost AI',
    intro: 'Questions about your resume, a payment or Auto Apply? Write to the PrimoBoost AI team and we will get back to you.',
    links: TOOLS,
  },
  '/careers': {
    title: 'Careers - Company-Wise Job Openings & Practice',
    description: 'Explore company-wise career opportunities and practice for specific company interviews. Browse jobs from top companies with domain-specific preparation resources.',
    h1: 'Company-wise job openings and practice',
    intro: 'Browse openings by company and practise for that company’s interview and aptitude rounds.',
    links: TOOLS,
  },
  '/webinars': {
    title: 'Webinars - Career Growth & Interview Preparation',
    description: 'Join live webinars on resume building, interview preparation, career growth strategies, and more. Learn from industry experts at PrimoBoost AI.',
    h1: 'Career webinars',
    intro: 'Live sessions on resume building, interview preparation and getting your first job.',
    links: TOOLS,
  },
};
