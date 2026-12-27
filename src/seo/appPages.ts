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
  /** Longer text, true to what the page does today (facts come from src/data/tutorials.ts). */
  sections?: { heading: string; text?: string; items?: string[] }[];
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
    sections: [
      {
        heading: 'How it works',
        items: [
          'Upload your current resume as a PDF or DOCX file.',
          'Paste the full job description, not just the job title. More detail gives a better match.',
          'See a predicted score before you pay, then choose a plan.',
          'Answer a few short questions about skills the job wants that your resume does not show.',
          'Review every change, compare the score before and after, and download the new resume as PDF or Word.',
        ],
      },
      {
        heading: 'Which plan to choose',
        text: 'Quick Scan aims to raise your score by about 20 points and is enough for most applications. Smart Optimize aims for a score of 80 or more. Deep Optimize aims for 90 or more, and also gives you interview questions and a cover letter.',
      },
      {
        heading: 'What it will not do',
        text: 'The optimizer only uses what is in your resume and what you confirm in the questions. It never invents numbers, companies or skills. If the job needs a skill you do not have, the skill gap plan shows what to learn instead.',
      },
    ],
    links: TOOLS,
  },
  '/score-checker': {
    title: 'ATS Resume Score Checker - Resume Analysis & ATS Compatibility Test',
    description: 'Check your resume ATS score against 30 deterministic, evidence-backed checks. Get detailed keyword analysis, formatting validation, and actionable improvement suggestions.',
    h1: 'Check your resume ATS score against a job',
    intro: 'Upload your resume and a job description. You get an ATS score, the missing keywords, formatting problems and what to fix first. Your first check is free, then ₹9 per check.',
    sections: [
      {
        heading: 'How to check your score',
        items: [
          'Upload your resume as a PDF or DOCX file. A text-based PDF works best, because a scanned photo is hard for ATS software to read.',
          'Paste the full job post: responsibilities, requirements and skills.',
          'Read your match score out of 100, the breakdown, and the job keywords your resume is missing.',
          'Start with the biggest gaps, because they move the score the most.',
        ],
      },
      {
        heading: 'What is a good ATS score?',
        text: 'Aim for 75 or more for the job you are applying to. Below 60 usually means missing keywords or a layout the ATS cannot read. Different jobs ask for different keywords, so check against the job you actually want.',
      },
      {
        heading: 'Common reasons for a low score',
        items: [
          'Tables, text boxes, columns or images that break ATS parsing.',
          'Unusual section names instead of Education, Experience, Projects and Skills.',
          'Skills you have but never mention in the words the job post uses.',
        ],
      },
    ],
    links: TOOLS,
  },
  '/jobs': {
    title: 'Latest Jobs - Fresher & Experienced Openings at Top Companies',
    description: 'Browse latest job openings at Google, TCS, Infosys, Wipro, Amazon & more top companies in India. Find fresher jobs, experienced roles, remote positions. Apply directly or use AI-powered auto-apply on PrimoBoost AI.',
    h1: 'Latest jobs for freshers and experienced candidates in India',
    intro: 'New openings are added every day and closed listings are removed. Filter by role, location, work type and experience. Auto Apply tailors your resume to the job, fills the form and sends it for you; where a company site does not allow that, Smart Apply gives you the tailored resume to submit yourself.',
    sections: [
      {
        heading: 'Before you apply',
        items: [
          'Read who can apply first. If the job asks for a batch year or degree you do not have, move to the next one.',
          'Match your resume to the job description. Use the same words the job uses for skills you really have.',
          'Apply early. Many fresher openings close before the last date once enough people apply.',
          'Never pay anyone for a job, an interview or an offer letter. Real employers do not ask for money.',
        ],
      },
    ],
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
  '/career-feed': {
    title: 'Career Feed - Hiring News, Assessments & Job Tips',
    description: 'Fresher hiring news, online assessment dates and quizzes, new jobs and resume tips for job seekers in India, in short swipeable posts.',
    h1: 'Career feed: hiring news, assessments and tips',
    intro: 'Short posts for freshers in India: which companies are hiring, assessment dates and practice questions, new jobs, and resume and interview tips.',
    links: TOOLS,
  },
  '/mock-interview': {
    title: 'AI Mock Interview - Practice with AI Interviewer',
    description: 'Practice interviews with our AI-powered mock interview system. Get real-time feedback, scoring, and improvement suggestions for technical and behavioral interviews.',
    h1: 'Practice interviews with an AI interviewer',
    intro: 'Pick a role, answer questions out loud and get a score with feedback on each answer. Mock interviews are free.',
    sections: [
      {
        heading: 'How a practice interview works',
        items: [
          'Pick the role, your level (fresher or experienced) and the type: HR, Technical, Behavioural or Mixed.',
          'Paste your resume or the job description if you want questions that match them.',
          'Type your answer, or speak if your browser supports it. You are never cut off.',
          'Each answer gets a score out of 10, what was good, what to improve, and a STAR check (Situation, Task, Action, Result).',
          'At the end you get a score out of 100 and the top 3 things to practise.',
        ],
      },
      {
        heading: 'Good to know',
        text: 'Practice is free. There is no camera and nothing is recorded. For "Tell me about a time" questions, one short true story scores higher than a list of adjectives.',
      },
    ],
    links: TOOLS,
  },
  '/linkedin-optimizer': {
    title: 'LinkedIn Profile Optimizer - Free LinkedIn Score & AI Rewrite',
    description: 'Upload your LinkedIn PDF and get a free LinkedIn profile score with the top fixes, then rewrite your headline, About, experience and skills for your target role.',
    h1: 'Free LinkedIn profile score and AI rewrite',
    intro: 'Upload your LinkedIn profile PDF to get a free score, the fixes that matter and a sample headline. The full rewrite uses 1 Quick credit.',
    sections: [
      {
        heading: 'How it works',
        items: [
          'On LinkedIn, open your profile, click More (or Resources) and choose Save to PDF.',
          'Upload the PDF and type the job you want, for example Data Analyst.',
          'Get your free score and a list of what to fix first.',
          'Tick the things a PDF cannot show, such as your photo or custom URL, so the score is accurate.',
        ],
      },
      {
        heading: 'What the full rewrite includes',
        text: 'You get 3 headlines, a new About section, better experience descriptions, skills to pin, a custom URL and banner text, all built only from what is in your profile. PrimoBoost AI does not change your LinkedIn profile. You copy the parts you like yourself.',
      },
    ],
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
  '/ats-16-parameter': {
    title: '16-Parameter ATS Score Checker - Detailed Resume Audit',
    description: 'Score your resume on 16 weighted ATS parameters, with or without a job description, and see which areas to fix first.',
    h1: '16-parameter ATS score checker',
    intro: 'A detailed resume audit. Upload your resume, add a job description if you have one, and get a score out of 100 with a breakdown across 16 weighted parameters.',
    sections: [
      {
        heading: 'How it works',
        items: [
          'Upload your resume.',
          'Paste a job description for a job-specific score, or leave it blank for a general ATS check.',
          'Turn on enhanced processing if your resume is a scanned PDF, an image or has a complex layout.',
          'Read your overall score, your match quality and the score for each parameter.',
        ],
      },
      {
        heading: 'When to use this instead of the score checker',
        text: 'Use this page when you do not have a job in mind yet and want a general check of your resume. When you are applying to a specific job, use the resume score checker, because it compares your resume with that job post.',
      },
    ],
    links: TOOLS,
  },
  '/guided-builder': {
    title: 'Guided Resume Builder for Freshers and Experienced',
    description: 'Build an ATS-friendly resume from scratch by answering simple questions step by step, then download it as PDF or Word.',
    h1: 'Build a resume from scratch, step by step',
    intro: 'Answer simple questions one section at a time and download a clean resume with a simple layout and standard headings that ATS software can read. It is made for freshers, students looking for internships and anyone without a resume yet.',
    sections: [
      {
        heading: 'The steps',
        items: [
          'Choose Fresher or Experienced. The order of the steps changes to match.',
          'Add your contact details and links such as LinkedIn and GitHub.',
          'Add your education, with CGPA or percentage.',
          'Describe internships or jobs in plain words. The AI turns your notes into resume bullets.',
          'Add 2 or 3 projects with the tools you used and what each one did.',
          'List skills and certifications, then generate a few summary options, pick one and edit it.',
          'Check every section and download as PDF or Word.',
        ],
      },
      {
        heading: 'No work experience?',
        text: 'Choose Fresher, and the builder puts education, projects and skills first. The AI never invents numbers, so add your own real results where you have them. Keep a fresher resume to one page.',
      },
    ],
    links: TOOLS,
  },
  '/linkedin-generator': {
    title: 'LinkedIn Message Generator - Connection, Referral and Job Messages',
    description: 'Write LinkedIn connection requests, referral requests, follow-ups and job inquiry messages from your own details.',
    h1: 'LinkedIn outreach message generator',
    intro: 'Choose what you want to say, fill in who you are writing to and why, and get ready-to-edit messages you can copy into LinkedIn.',
    sections: [
      {
        heading: 'Messages you can write',
        items: [
          'Connection request',
          'Cold outreach',
          'Follow-up',
          'Job inquiry',
          'Referral request, with the job ID if you have one',
        ],
      },
      {
        heading: 'How to get more replies',
        text: 'Add something specific about the person or the job, keep the message short and ask for one thing only. Always read and edit the message before you send it, so it sounds like you.',
      },
    ],
    links: TOOLS,
  },
  '/portfolio-builder': {
    title: 'Portfolio Builder',
    description: 'Build a professional portfolio website from your resume in minutes. AI-powered portfolio generation for freshers and experienced professionals.',
    h1: 'AI portfolio builder',
    intro: 'Turn your resume into a portfolio website you can share with recruiters.',
    sections: [
      {
        heading: 'How it works',
        items: [
          'Pick your profile type: fresher, student or experienced.',
          'Add a target role if you have one, for example Full Stack Developer or Data Analyst.',
          'Upload your resume as TXT, PDF, DOC or DOCX (up to 5MB), or paste the text.',
          'The AI writes the page content from your resume.',
        ],
      },
      {
        heading: 'When a portfolio helps',
        text: 'A portfolio is most useful for roles where people want to see your work, such as development, data and design. Link to projects a recruiter can open, and put the portfolio link in your resume header and LinkedIn profile.',
      },
    ],
    links: TOOLS,
  },
  '/all-tools': {
    title: 'All Resume, Job and Interview Tools',
    description: 'Every PrimoBoost AI tool in one place: resume score check, JD optimizer, guided builder, LinkedIn tools, mock interviews and job search.',
    h1: 'All PrimoBoost AI tools',
    intro: 'Not sure where to start? If you have a resume, check its score first. If you do not, build one with the guided builder.',
    sections: [
      {
        heading: 'Resume tools',
        items: [
          'Resume score checker: see how well your resume matches a job and what to fix.',
          'JD optimizer: rewrite your resume for one job, using only what you have really done.',
          'Guided resume builder: make a resume from scratch, step by step.',
          '16-parameter checker: a general audit that works without a job description.',
        ],
      },
      {
        heading: 'Job search and interviews',
        items: [
          'Latest jobs: new openings with Auto Apply or Smart Apply.',
          'AI mock interview: free practice with feedback on every answer.',
          'LinkedIn optimizer: a free profile score and fix list.',
          'LinkedIn message generator: connection, referral and follow-up messages.',
          'Portfolio builder: turn your resume into a website.',
        ],
      },
      {
        heading: 'Free guides',
        text: 'Read resume guides by role, ATS keywords, resume templates, referral message templates, campus placement advice and common interview questions.',
      },
    ],
    links: TOOLS,
  },
  '/session': {
    title: 'CareerBooster - 1:1 Resume and Career Session',
    description: 'Book a one-to-one session for resume review, job-search direction and interview strategy.',
    h1: '1:1 resume and career session',
    intro: 'CareerBooster is for job seekers who want a person to look at their resume, not only a tool. It combines a resume review with job-search direction and interview strategy.',
    sections: [
      {
        heading: 'How booking works',
        items: [
          'Sign in and pick a date.',
          'Choose an available time slot.',
          'Pay securely.',
          'Get your confirmation, along with bonus credits for the resume tools.',
        ],
      },
      {
        heading: 'How to prepare',
        text: 'Bring your current resume and one or two job posts you want to apply for. Checking your resume score first helps, because the session can start with the gaps you already know about. A session improves your preparation. It cannot guarantee an interview or a job.',
      },
    ],
    links: TOOLS,
  },
  '/referrals': {
    title: 'Referral Requests for Jobs',
    description: 'Browse referral listings, see the role details and price, and submit your resume for a referral.',
    h1: 'Request a job referral',
    intro: 'See roles that are open for referral, with the company, experience range and location. Each listing shows its price before you pay.',
    sections: [
      {
        heading: 'How it works',
        items: [
          'Sign in and open a listing to see the full role details and price.',
          'Pay for the listing you want.',
          'Submit your contact email and a PDF of your resume so our team can process it.',
        ],
      },
      {
        heading: 'Before you request a referral',
        text: 'A referral helps your application get seen, but the company still decides. Tailor your resume to the role first. Listings change, so if nothing fits today, check again later. If you know someone at the company, ask them directly with one of our free referral message templates.',
      },
    ],
    links: TOOLS,
  },
};
