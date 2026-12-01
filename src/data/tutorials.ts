// Step-by-step written guides for /tutorials/<slug>. Every step describes the real
// screen as it is today; update the guide when the flow changes.

export interface Tutorial {
  slug: string;
  title: string;
  summary: string;
  category: 'Resume' | 'Jobs' | 'LinkedIn' | 'Interview';
  minutes: number;
  /** Who this guide is for, in one line. */
  forWho: string;
  steps: { title: string; text: string }[];
  tips: string[];
  faqs: { question: string; answer: string }[];
  cta: { label: string; path: string };
}

export const TUTORIALS: Tutorial[] = [
  {
    slug: 'check-resume-score',
    title: 'How to check your resume ATS score for a job',
    summary: 'Upload your resume, paste the job description, and get an ATS match score with a list of what to fix. Your first check is free.',
    category: 'Resume',
    minutes: 3,
    forWho: 'Anyone who wants to know if their resume will pass a company\'s ATS software for a specific job.',
    steps: [
      { title: 'Open the Resume Score Checker', text: 'Use the home page button "Check my resume score free", or open Score Checker from the menu. Sign in so your free check is saved to your account.' },
      { title: 'Upload your resume', text: 'Upload a PDF or Word (DOCX) file. A text-based PDF works best. A scanned photo of a resume is hard for ATS software to read, so it will score low with real companies too.' },
      { title: 'Paste the job description', text: 'Copy the full job post: responsibilities, requirements and skills, not just the title. The score shows how well your resume matches this job. Your experience level is detected from the job description; change it if it is wrong.' },
      { title: 'Run the check', text: 'Your first check is free, once per account. After that, each check costs ₹9. It takes under a minute.' },
      { title: 'Read the score and the fixes', text: 'You get a match score out of 100, a breakdown by parameter, and the job keywords your resume is missing. Start with the biggest gaps; they move the score the most.' },
      { title: 'Fix your resume for this job', text: 'Click "Fix my resume for this job" to open the JD Optimizer with your resume and the job already filled in. It rewrites your resume for that job and shows the score before and after.' },
    ],
    tips: [
      'Use a simple one-column layout. Tables, text boxes and images often break ATS parsing.',
      'Keep section headings standard: Education, Experience, Projects, Skills.',
      'Check against the job you actually want. Different jobs ask for different keywords.',
    ],
    faqs: [
      { question: 'Is the resume score check free?', answer: 'Your first check is free, once per account. Each later check is ₹9.' },
      { question: 'What is a good ATS score?', answer: 'Aim for 75 or more for the job you are applying to. Below 60 usually means missing keywords or a layout the ATS cannot read.' },
      { question: 'Why do I need a job description?', answer: 'ATS software compares your resume with the job post. Without the job, a score cannot tell you which keywords that employer is looking for.' },
    ],
    cta: { label: 'Check my resume score', path: '/score-checker' },
  },
  {
    slug: 'tailor-resume-to-job-description',
    title: 'How to tailor your resume to a job description',
    summary: 'Use the JD Optimizer to rewrite your resume for one job and see your score before and after.',
    category: 'Resume',
    minutes: 5,
    forWho: 'Job seekers applying to a specific job who want a higher match score.',
    steps: [
      { title: 'Open the JD Optimizer', text: 'Go to the Optimizer page and sign in. Each optimization uses 1 credit from your account.' },
      { title: 'Upload your current resume', text: 'Upload your resume as a PDF or DOCX file. The optimizer only uses what is in your resume, so make sure your projects, internships and skills are all there.' },
      { title: 'Paste the full job description', text: 'Copy the whole job post, not just the title. More detail gives a better match.' },
      { title: 'Choose a plan', text: 'Quick Scan (₹19) aims to raise your score by about 20 points. Smart Optimize (₹49) aims for 80 or more. Deep Optimize (₹99) aims for 90 or more, and also gives you interview questions and a cover letter. Before you pay, you see a predicted score for your resume.' },
      { title: 'Answer the questions honestly', text: 'You may be asked a few short questions about skills the job wants that your resume does not show. Only say yes to what you have really done. Your answers are added to your resume.' },
      { title: 'Review the result', text: 'You see the score before and after, and every change. Read each line, because the interviewer can ask about any of it.' },
      { title: 'Download and apply', text: 'Download the new resume as PDF or Word and use it for this job. For a different job, optimize again with that job description.' },
    ],
    tips: [
      'One resume per job type works better than one resume for everything.',
      'If the job needs a skill you do not have, the skill gap plan shows what to learn. It will not be faked on your resume.',
      'Paste the job description in English, exactly as posted.',
    ],
    faqs: [
      { question: 'Will the optimizer add skills I do not have?', answer: 'No. It only uses what is in your resume and what you confirm in the questions. It never invents numbers, companies or skills.' },
      { question: 'Which plan should a fresher choose?', answer: 'Quick Scan is enough for most applications. Use Smart or Deep for the jobs you want most.' },
    ],
    cta: { label: 'Tailor my resume', path: '/optimizer' },
  },
  {
    slug: 'build-resume-guided-builder',
    title: 'How to build a resume from scratch (fresher or experienced)',
    summary: 'Answer simple questions step by step, then download a clean, ATS-friendly resume.',
    category: 'Resume',
    minutes: 10,
    forWho: 'Freshers, students looking for internships, and anyone without a resume yet.',
    steps: [
      { title: 'Open the Guided Builder', text: 'Go to the Guided Resume Builder and sign in.' },
      { title: 'Choose your experience level', text: 'Pick Fresher if you are a student or recent graduate (internships count here), or Experienced if you have full-time work. The steps change to match.' },
      { title: 'Fill in contact details', text: 'Enter your name, phone, email, city, and links such as LinkedIn and GitHub. You can leave out "https://"; it is added for you.' },
      { title: 'Add education', text: 'Enter your degree, branch, college, years, and CGPA or percentage. For freshers, education goes near the top.' },
      { title: 'Add work experience or internships', text: 'For each role, write what you did in plain words. The AI turns your notes into resume bullets but never invents numbers, so add your own real results where you have them.' },
      { title: 'Add projects', text: 'For freshers, projects are the strongest section. Add 2 or 3, with the tools you used and what each project did.' },
      { title: 'Add skills and certifications', text: 'List the tools and languages you can actually use. Duplicates are removed for you.' },
      { title: 'Write the summary', text: 'The summary comes after your other details, so it can be written from them. Generate a few options, pick one and edit it.' },
      { title: 'Review and download', text: 'Check every section on the review page, then download as PDF or Word.' },
    ],
    tips: [
      'Write "Used Python and Pandas to clean 3 datasets for my final-year project", not "Hardworking and quick learner".',
      'Keep a fresher resume to one page.',
      'After downloading, check your score against a real job description.',
    ],
    faqs: [
      { question: 'Can I make a resume with no work experience?', answer: 'Yes. Choose Fresher, and the builder puts education, projects and skills first.' },
      { question: 'Is the resume ATS-friendly?', answer: 'Yes. It uses a simple layout with standard headings that ATS software can read.' },
    ],
    cta: { label: 'Start building', path: '/guided-builder' },
  },
  {
    slug: 'find-jobs-and-auto-apply',
    title: 'How to find jobs and use Auto Apply',
    summary: 'Browse new jobs, then let Auto Apply tailor your resume and submit the application for you.',
    category: 'Jobs',
    minutes: 5,
    forWho: 'Job seekers who want to apply to more jobs in less time.',
    steps: [
      { title: 'Open Jobs', text: 'Go to the Jobs page and filter by role, location, work type and experience. New jobs are added every day.' },
      { title: 'Upload your resume once', text: 'The first time you click Auto Apply, you are asked to upload your resume. It is then tailored to each job you apply for.' },
      { title: 'Complete your profile', text: 'Job forms are filled from your profile, so Auto Apply needs your full name, email, a 10-digit phone number, city and education. If something is missing, you are shown exactly what to add.' },
      { title: 'Agree once', text: 'Before anything is sent in your name, you are asked to agree to Auto Apply applying for you. You only do this once.' },
      { title: 'Click Auto Apply or Smart Apply', text: 'Auto Apply tailors your resume to the job, fills the form and submits it for you. Some company sites do not allow this; those jobs show Smart Apply instead, which tailors your resume so you can submit it on the company site yourself. Auto Apply uses 1 Auto Apply credit per job (packs from ₹29 for 1 to ₹549 for 25). Smart Apply uses 1 Quick credit. If you run out, you are asked to buy the credit that job needs.' },
      { title: 'Track your applications', text: 'See every application and its status on the Auto Applied page. If the employer\'s site fails and the application cannot be sent, your credit is refunded.' },
    ],
    tips: [
      'Apply within the first few days after a job is posted. Older jobs get many more applicants.',
      'Keep your profile up to date. With a wrong phone number, recruiters cannot reach you.',
      'Read the job before applying. Applying to jobs that do not fit wastes credits.',
    ],
    faqs: [
      { question: 'How much does Auto Apply cost?', answer: 'Auto Apply uses 1 Auto Apply credit per job: ₹29 for 1, ₹129 for 5, ₹239 for 10, ₹549 for 25. It includes tailoring your resume, filling the form and sending it. If the company site fails, the credit comes back. Smart Apply uses 1 Quick credit.' },
      { question: 'What if the application fails?', answer: 'If the employer\'s site fails and the application is not sent, the credit goes back to your account.' },
      { question: 'What is the difference between Auto Apply and Smart Apply?', answer: 'Auto Apply submits the application for you. Smart Apply prepares a tailored resume, and you submit it on the company site yourself.' },
    ],
    cta: { label: 'Browse jobs', path: '/jobs' },
  },
  {
    slug: 'optimize-linkedin-profile',
    title: 'How to optimize your LinkedIn profile',
    summary: 'Get a free LinkedIn profile score, see what to fix first, and get a rewrite built from your own profile.',
    category: 'LinkedIn',
    minutes: 6,
    forWho: 'Students and job seekers who want recruiters to find them on LinkedIn.',
    steps: [
      { title: 'Save your LinkedIn profile as a PDF', text: 'On LinkedIn, open your profile, click More (or Resources) and choose Save to PDF.' },
      { title: 'Open the LinkedIn Optimizer', text: 'Go to the LinkedIn Optimizer, sign in, and upload the PDF. You can also use your PrimoBoost profile instead. With the PrimoBoost Chrome extension installed, you can import straight from your own LinkedIn profile; nothing is changed there.' },
      { title: 'Enter your target role', text: 'Type the job you want, for example "Data Analyst". The score and advice are based on that role.' },
      { title: 'Get your free score', text: 'Click "Get my free LinkedIn score". You see a score and a "What to fix first" list, with the most important fix at the top.' },
      { title: 'Tick what your profile already has', text: 'Some things, like your photo or custom URL, are not in the PDF. Tick the ones you have so the score is accurate.' },
      { title: 'Try the free headline sample', text: 'Generate one free headline to see what the rewrite looks like.' },
      { title: 'Rewrite the whole profile (optional)', text: 'For 1 Quick credit you get 3 headlines, a new About section, better experience descriptions, skills to pin, a custom URL and banner text. All of it is built only from what is in your profile. Copy each part into LinkedIn yourself.' },
    ],
    tips: [
      'Your headline is the most-read line on your profile. Put your target role and 2 or 3 key skills in it.',
      'Use the job title words recruiters search for.',
      'Pin your 3 strongest skills for your target role.',
    ],
    faqs: [
      { question: 'Is the LinkedIn score free?', answer: 'Yes. The score, the fix list and one headline sample are free. The full rewrite uses 1 Quick credit.' },
      { question: 'Does PrimoBoost change my LinkedIn profile?', answer: 'No. You copy the parts you like into LinkedIn yourself.' },
    ],
    cta: { label: 'Optimize my LinkedIn', path: '/linkedin-optimizer' },
  },
  {
    slug: 'practice-mock-interview',
    title: 'How to practise with the AI mock interview',
    summary: 'Answer real interview questions by typing or speaking, and get honest feedback on every answer.',
    category: 'Interview',
    minutes: 15,
    forWho: 'Freshers and job seekers preparing for HR, technical or behavioural rounds.',
    steps: [
      { title: 'Open Mock Interview', text: 'Go to Mock Interview. It is free. There is no camera and nothing is recorded.' },
      { title: 'Set up the interview', text: 'Pick the role, your level (fresher or experienced) and the type: HR, Technical, Behavioural or Mixed. You can paste your resume or the job description so the questions match them.' },
      { title: 'Answer each question', text: 'Type your answer, or speak if your browser supports it. Take your time; you are never cut off.' },
      { title: 'Read the feedback', text: 'Each answer gets a score out of 10, what was good, what to improve, and a STAR check (Situation, Task, Action, Result). In the example answer, numbers you should fill in with your own are shown as [X].' },
      { title: 'Answer the follow-up', text: 'Like a real interviewer, it may ask a follow-up question about your answer.' },
      { title: 'Get your final report', text: 'At the end you get a score out of 100, scores for each category, the top 3 things to practise, and a recap of every question. You can save it as a PDF.' },
    ],
    tips: [
      'For "Tell me about a time…" questions, use STAR: what happened, your task, what you did, and the result.',
      'One real example beats three adjectives. "I am a team player" scores low; a short true story scores high.',
      'Do the interview again after working on your top 3. Your score shows the progress.',
    ],
    faqs: [
      { question: 'Is the mock interview free?', answer: 'Yes, practice is free.' },
      { question: 'Does it record me?', answer: 'No. There is no camera and nothing is recorded.' },
    ],
    cta: { label: 'Start a mock interview', path: '/mock-interview' },
  },
];

export const getTutorialBySlug = (slug: string) => TUTORIALS.find((t) => t.slug === slug);
