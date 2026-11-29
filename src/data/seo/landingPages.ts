import type { RoleFaq } from './roles';
import type { InternalLink } from '../../seo/internalLinks';
import { CORE_LINKS } from '../../seo/internalLinks';

export interface LandingSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface SeoLandingPageData {
  slug: string;
  path: string;
  title: string;
  metaDescription: string;
  h1: string;
  heroParagraph: string;
  keywords?: string;
  sections: LandingSection[];
  faqs: RoleFaq[];
  primaryCta: InternalLink;
  secondaryCta: InternalLink;
}

export const SEO_LANDING_PAGES: SeoLandingPageData[] = [
  {
    slug: 'resume-keywords',
    path: '/resume-keywords',
    title: 'Resume Keywords by Role — What ATS Actually Scans For',
    metaDescription: 'Which resume keywords actually matter to ATS software, how to find the right ones for a specific job description, and mistakes that hurt your keyword match score.',
    h1: 'Resume Keywords: What ATS Software Actually Scans For',
    heroParagraph: 'Most "keyword stuffing" advice is wrong. ATS software doesn\'t reward the most keywords — it rewards the right keywords, used naturally, that match what a specific job description is actually asking for.',
    keywords: 'resume keywords, ATS resume keywords, resume keyword checker, resume keyword optimization, keyword match score',
    sections: [
      {
        heading: 'Where resume keywords actually come from',
        paragraphs: [
          'The single best source of keywords for any application is the job description itself — the required skills, tools, certifications and even the exact job title. ATS software is typically matching your resume text against that JD, not against some universal "best keywords" list.',
        ],
        bullets: [
          'Required and preferred skills sections of the JD',
          'Tools, frameworks and platforms named explicitly (e.g. "Java" vs "programming languages")',
          'The exact job title and any level qualifiers ("Senior", "Lead")',
          'Certifications or qualifications mentioned as requirements',
        ],
      },
      {
        heading: 'How to use them without keyword stuffing',
        paragraphs: [
          'Work each relevant keyword into a real bullet point that describes something you actually did — not a bare list at the bottom of the page. A keyword with no supporting context reads as stuffing to both ATS relevance scoring and human reviewers.',
        ],
        bullets: [
          'Use the exact term from the JD once in a bullet, not five variations of it',
          'Match both the acronym and full form once each (e.g. "SEO" and "search engine optimization")',
          'Avoid hiding keywords in white text or tiny fonts — modern ATS and recruiters both catch this and it can get an application rejected outright',
        ],
      },
      {
        heading: 'Role-specific keyword lists',
        paragraphs: [
          'Keyword needs vary enormously by role — a Data Analyst resume and a DevOps Engineer resume should not share a keyword list. See role-specific ATS keywords, skills and sample bullet points on the resume-by-role hub.',
        ],
      },
    ],
    faqs: [
      { question: 'How many keywords should a resume include?', answer: 'There\'s no magic number — match the 8-12 most important terms from the specific job description, worked naturally into real bullet points, rather than hitting an arbitrary keyword count.' },
      { question: 'Can I check my keyword match score?', answer: 'Yes — paste your resume and a job description into the Resume Score Checker (first check free) to see your current match and what\'s missing.' },
    ],
    primaryCta: CORE_LINKS.scoreChecker,
    secondaryCta: CORE_LINKS.optimizer,
  },
  {
    slug: 'resume-templates',
    path: '/resume-templates',
    title: 'ATS-Friendly Resume Templates & Formats',
    metaDescription: 'What actually makes a resume template ATS-friendly, common formatting mistakes that break parsing, and how to pick a format for your experience level.',
    h1: 'ATS-Friendly Resume Templates & Formats',
    heroParagraph: 'A visually striking resume template can silently fail an ATS scan if it uses tables, columns, text boxes or icons the parser can\'t read. Here\'s what actually matters in a resume format.',
    keywords: 'resume templates, ATS friendly resume template, resume format, resume format for freshers, single column resume',
    sections: [
      {
        heading: 'What makes a template ATS-friendly',
        bullets: [
          'Single-column layout — multi-column templates often get scrambled by ATS parsers',
          'Standard section headers ("Experience", "Education", "Skills") instead of creative labels',
          'No text inside tables, images, headers/footers, or embedded graphics',
          'Standard, widely available fonts (Arial, Calibri, Georgia) rather than decorative fonts',
          'Reverse-chronological order for work experience, which both ATS and recruiters expect by default',
        ],
      },
      {
        heading: 'Formatting mistakes that break parsing',
        bullets: [
          'Contact info placed inside a header/footer — many parsers skip these entirely',
          'Skills or dates inside tables — some ATS engines read tables in the wrong order or drop them',
          'Icons used instead of text labels for email/phone/LinkedIn',
          'Non-standard date formats that confuse automatic experience-duration calculations',
        ],
      },
      {
        heading: 'Choosing a format for your experience level',
        paragraphs: [
          'Freshers and early-career candidates should generally stay to one page and lead with education/projects if work experience is limited. Experienced professionals (5+ years) can extend to two pages, leading with a strong work-experience section.',
        ],
      },
    ],
    faqs: [
      { question: 'Should I use a Word template or build from scratch?', answer: 'Either works as long as it stays single-column with standard headers — the safest approach is starting from a guided builder that produces ATS-safe structure by default.' },
      { question: 'Is a one-page resume mandatory?', answer: 'For freshers and early-career roles, yes as a strong default. Experienced professionals with 8+ years can justify a second page if every line adds real value.' },
    ],
    primaryCta: CORE_LINKS.guidedBuilder,
    secondaryCta: CORE_LINKS.scoreChecker,
  },
  {
    slug: 'resume-examples',
    path: '/resume-examples',
    title: 'Resume Examples by Role & Experience Level',
    metaDescription: 'Resume examples and bullet-point structures by role and experience level, from freshers to senior professionals, focused on what actually gets shortlisted.',
    h1: 'Resume Examples by Role & Experience Level',
    heroParagraph: 'Generic "resume examples" rarely map to your actual situation. What matters is seeing bullet-point structure and content depth for your specific role and experience level.',
    keywords: 'resume examples, resume samples, resume examples for freshers, experienced resume example, resume bullet points examples',
    sections: [
      {
        heading: 'What a strong resume bullet actually looks like',
        paragraphs: [
          'The most common pattern that works across roles: what you did, how (tools/method), and the measurable result. Weak bullets describe duties; strong bullets describe outcomes.',
        ],
        bullets: [
          'Weak: "Responsible for managing social media accounts."',
          'Strong: "Grew Instagram engagement 34% in 3 months by shifting content mix to short-form video, using Meta Ads Manager for paid boosts."',
          'Weak: "Worked on backend APIs."',
          'Strong: "Built and optimized 6 REST APIs handling 2M+ daily requests, cutting average response time from 400ms to 120ms."',
        ],
      },
      {
        heading: 'By experience level',
        bullets: [
          'Freshers: lead with academic projects and internships, quantify with scope (dataset size, users, team size) even without a salary/revenue number',
          'Early career (1-3 yrs): 1-2 solid roles with 3-4 bullets each, one dedicated skills section',
          'Mid-level (3-8 yrs): scope and ownership matter more than task lists — show what you owned end-to-end',
          'Senior (8+ yrs): leadership, strategic impact and cross-team influence should dominate over individual tasks',
        ],
      },
      {
        heading: 'See examples for your specific role',
        paragraphs: ['Role-specific skills, keywords and sample bullet structures are available for 60+ job titles on the resume-by-role hub.'],
      },
    ],
    faqs: [
      { question: 'Should I copy example bullet points directly?', answer: 'No — copy the structure (action, method, measurable result), not the wording. ATS and recruiters both see the same generic templates constantly, and copied text won\'t reflect your actual experience.' },
    ],
    primaryCta: CORE_LINKS.optimizer,
    secondaryCta: CORE_LINKS.resumeTemplates,
  },
  {
    slug: 'campus-placement-resume',
    path: '/campus-placement-resume',
    title: 'Campus Placement Resume Guide (India)',
    metaDescription: 'How to build a resume for campus placements in India: what placement cell screening and company ATS systems look for, and common fresher resume mistakes.',
    h1: 'Campus Placement Resume Guide',
    heroParagraph: 'Campus placement resumes get screened twice — once by your college placement cell, and again by each company\'s own ATS or recruiter. Both are looking for slightly different things.',
    keywords: 'campus placement resume, campus placement resume format, fresher resume for placements, placement resume tips India',
    sections: [
      {
        heading: 'What placement cells typically require',
        bullets: [
          'CGPA/percentage prominently and accurately stated (many companies hard-filter on this)',
          'A consistent format across the batch, since placement cells often standardize resumes',
          'Complete, verifiable academic timeline with no gaps left unexplained',
        ],
      },
      {
        heading: 'What company ATS and recruiters look for beyond that',
        bullets: [
          'Relevant coding platform scores (LeetCode, HackerRank, Codeforces) for technical roles',
          'Internship and academic project detail — treat these as your "work experience" section',
          'Certifications (NPTEL, Coursera, vendor certifications) relevant to the role',
          'Keyword alignment to the specific job role/track you\'re applying for, not just "software developer"',
        ],
      },
      {
        heading: 'Common fresher resume mistakes',
        bullets: [
          'Listing every course from the syllabus instead of relevant coursework only',
          'Vague project descriptions with no tech stack or outcome mentioned',
          'Objective statements that say nothing role-specific ("seeking a challenging position")',
          'Two-page resumes — freshers should almost always stay to one page',
        ],
      },
    ],
    faqs: [
      { question: 'Should freshers include a resume objective?', answer: 'A short, role-specific summary can help, but skip generic filler — if it doesn\'t mention the target role or a specific strength, cut it and use the space for a project bullet instead.' },
      { question: 'How do I stand out with no work experience?', answer: 'Depth beats breadth — one or two well-explained projects with real technical detail and outcomes outperform a long list of shallow ones.' },
    ],
    primaryCta: CORE_LINKS.guidedBuilder,
    secondaryCta: CORE_LINKS.scoreChecker,
  },
  {
    slug: 'referral-message-templates',
    path: '/referral-message-templates',
    title: 'Referral Request Message Templates That Get Replies',
    metaDescription: 'Referral request message templates for LinkedIn and email, with guidance on when to send them and how to follow up without being pushy.',
    h1: 'Referral Request Templates That Get Replies',
    heroParagraph: 'Most referral requests get ignored because they ask for a favor before giving the other person any reason or easy way to say yes. A good template fixes both.',
    keywords: 'referral request message, referral message template, LinkedIn referral request, how to ask for a referral',
    sections: [
      {
        heading: 'LinkedIn connection + referral request (cold)',
        paragraphs: [
          '"Hi [Name], I noticed you work on [team/product] at [Company] — I\'m applying for the [Role] opening ([link if available]) and my background in [1 specific relevant skill/experience] seems like a strong fit. Would you be open to a referral, or a quick chat about the team? Happy to share my resume either way."',
        ],
      },
      {
        heading: 'Warm request (existing connection)',
        paragraphs: [
          '"Hey [Name], hope you\'re doing well! I saw [Company] is hiring for [Role] and thought of you. I\'ve got [X years / specific relevant experience] and think I\'d be a strong fit — would you be comfortable referring me? I can send over my resume and the JD, no pressure either way."',
        ],
      },
      {
        heading: 'Follow-up (after 5-7 days of silence)',
        paragraphs: [
          '"Hi [Name], just following up in case my last message got buried — totally understand if now isn\'t the right time. If it\'s easier, I\'m happy to just send my resume for you to forward whenever convenient."',
        ],
      },
      {
        heading: 'What actually improves reply rate',
        bullets: [
          'Name the specific role and, if possible, link the job posting — makes it a 30-second action for them',
          'Give one concrete, relevant qualification, not a generic "I\'d be a great fit"',
          'Make declining or ignoring easy and pressure-free — this paradoxically increases response rate',
          'Always attach or link a resume already tailored to that specific role',
        ],
      },
    ],
    faqs: [
      { question: 'How soon should I follow up after a referral request?', answer: 'Wait 5-7 days before a single, low-pressure follow-up. More than one follow-up without a reply is usually counterproductive.' },
      { question: 'Should I ask people I don\'t know for a referral?', answer: 'Yes, this is normal on LinkedIn — just make the ask specific, low-effort for them, and easy to decline, and lead with what value you bring rather than what you need.' },
    ],
    primaryCta: CORE_LINKS.referrals,
    secondaryCta: CORE_LINKS.linkedinGenerator,
  },
  {
    slug: 'jd-resume-optimizer',
    path: '/jd-resume-optimizer',
    title: 'JD Resume Optimizer — Tailor Your Resume to Any Job Description',
    metaDescription: 'How JD-based resume optimization works, why tailoring to each job description improves ATS match score, and when to use it versus a generic resume.',
    h1: 'JD Resume Optimizer: Tailor Your Resume to Any Job Description',
    heroParagraph: 'A JD resume optimizer compares your resume against a specific job description and rewrites weak or missing sections so your keyword match, relevant skills and phrasing line up with what that job is actually asking for.',
    keywords: 'JD resume optimizer, job description based resume, resume tailored to job description, resume JD matching tool',
    sections: [
      {
        heading: 'How JD-based optimization works',
        bullets: [
          'Parses the job description for required skills, tools and qualifications',
          'Compares them against your current resume content and flags gaps',
          'Suggests rewritten bullet points that surface your matching experience explicitly',
          'Recalculates an ATS match score so you can see the before/after difference',
        ],
      },
      {
        heading: 'Why tailoring matters more than a "perfect" generic resume',
        paragraphs: [
          'ATS software and recruiters are both matching against a specific role, not judging your resume in the abstract. Two equally qualified candidates can get very different ATS scores purely based on how closely their resume language mirrors the JD.',
        ],
      },
      {
        heading: 'When to tailor manually vs use a tool',
        paragraphs: [
          'For one or two applications, manual tailoring is manageable. Past that, an AI optimizer saves real time while staying consistent — it applies the same rigor to application #20 as application #1, which manual editing rarely does once fatigue sets in.',
        ],
      },
    ],
    faqs: [
      { question: 'Does the optimizer invent experience I don\'t have?', answer: 'No — it rephrases and prioritizes your real, existing experience to match the JD\'s language; it doesn\'t fabricate skills or achievements you haven\'t actually done.' },
      { question: 'How is this different from the Resume Score Checker?', answer: 'The Score Checker diagnoses gaps and gives you a match score; the JD Optimizer goes a step further and actively rewrites the content to close those gaps.' },
    ],
    primaryCta: CORE_LINKS.optimizer,
    secondaryCta: CORE_LINKS.scoreChecker,
  },
  {
    slug: 'interview-questions',
    path: '/interview-questions',
    title: 'Common Interview Questions & How to Answer Them',
    metaDescription: 'The interview questions that come up most often across roles in India, why interviewers ask them, and how to structure a strong answer.',
    h1: 'Common Interview Questions & How to Answer Them',
    keywords: 'interview questions, common interview questions, behavioral interview questions, technical interview questions India',
    heroParagraph: 'Most interviews reuse a small set of question types. Knowing what each is actually testing for matters more than memorizing a "perfect" answer.',
    sections: [
      {
        heading: '"Tell me about yourself"',
        paragraphs: [
          'This is testing communication and relevance filtering, not asking for your life story. Structure: current role/status → one or two most relevant achievements → why this role/company specifically. Keep it under 90 seconds.',
        ],
      },
      {
        heading: '"Tell me about a time you faced a challenge" (behavioral)',
        paragraphs: [
          'Use the STAR structure: Situation, Task, Action, Result. Interviewers are testing whether you can clearly explain your own reasoning and ownership, not just whether the outcome was good.',
        ],
      },
      {
        heading: 'Technical/role-specific questions',
        paragraphs: [
          'These test depth, not breadth — interviewers usually go deeper on 2-3 topics rather than surveying everything. Be ready to explain the "why" behind any tool or approach listed on your resume; anything you write there is fair game to be probed.',
        ],
      },
      {
        heading: '"Why should we hire you?" / "Why this company?"',
        paragraphs: [
          'This tests whether you\'ve actually researched the role and company versus sending a generic application. A specific, researched answer (a product feature, a team\'s recent work, a value you genuinely align with) outperforms generic enthusiasm every time.',
        ],
      },
      {
        heading: 'Practice with realistic mock interviews',
        paragraphs: ['Reading question lists only goes so far — practicing out loud against realistic follow-up questions is what actually builds interview confidence.'],
      },
    ],
    faqs: [
      { question: 'Should I memorize answers word for word?', answer: 'No — memorize the structure and key points, not exact wording. Word-for-word memorized answers tend to sound rehearsed and fall apart under follow-up questions.' },
      { question: 'How do I prepare for questions I can\'t predict?', answer: 'Practice the underlying skill (clear, structured thinking on the spot) with realistic mock interviews rather than trying to predict every possible question.' },
    ],
    primaryCta: CORE_LINKS.mockInterview,
    secondaryCta: CORE_LINKS.optimizer,
  },
];

export function getLandingPageBySlug(slug: string): SeoLandingPageData | undefined {
  return SEO_LANDING_PAGES.find((p) => p.slug === slug);
}
