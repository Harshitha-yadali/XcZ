import type { JobUpdate, JobUpdateCategory } from '../types/jobs';

/**
 * Launch posts for /career-feed. Admins add, edit and delete posts on that page
 * (job_updates table). New ones show above these; editing one of these saves a row
 * that replaces it, found by `metadata.replaces`. Every news post names its source.
 */
export type FeedKind = 'news' | 'skills' | 'assessment' | 'tips' | 'discussion' | 'job';

export interface FeedPost {
  id: string;
  kind: FeedKind;
  /** An admin's own category. Without one, the kind's usual name is shown. */
  label?: string;
  /** job_updates row, for posts an admin wrote or edited. */
  rowId?: string;
  /** An admin removed this launch post. */
  hidden?: boolean;
  /** Swipeable cards; the first one is the headline. Words in **stars** are coloured. */
  slides: string[];
  caption: string;
  tags?: string[];
  /** Big number shown above the headline. */
  stat?: string;
  /** The first card is code. */
  code?: boolean;
  /** Uploaded pictures; shown instead of the cards. */
  images?: string[];
  source?: { label: string; url: string };
  cta?: { label: string; href: string };
  /** One tap shows the answer. `answer` is the index of the right option; leave it out for opinion posts. */
  quiz?: { options: string[]; answer?: number; explain: string };
  /** Last day (YYYY-MM-DD, India time) the post is shown. */
  expires?: string;
  /** When it was posted (ISO time). */
  date?: string;
}

const FPJ = {
  label: 'Source: Free Press Journal, 26 Oct 2026',
  url: 'https://www.freepressjournal.in/business/indian-it-giants-add-14000-employees-in-q2',
};

export const FEED_POSTS: FeedPost[] = [
  {
    id: 'tcs-nqt-dec-2026',
    kind: 'assessment',
    slides: ['TCS iON NQT: what to check before you book'],
    caption: 'TCS iON NQT is taken at an authorised test centre. Check the next date, eligibility for your test variant, and the fee on the official TCS iON page before registering. This is an independent career update, not a TCS job listing.',
    tags: ['TCSNQT', 'OnlineAssessment'],
    source: { label: 'Source: TCS iON official page', url: 'https://www.tcsion.com/hub/national-qualifier-test/' },
    expires: '2026-12-14',
  },
  {
    id: 'tcs-24000-freshers',
    kind: 'news',
    stat: '24,000',
    slides: ['freshers joined TCS in **six months**', '10,000 of them joined in the September quarter alone', 'Next hiring depends on demand, mainly for AI skills'],
    caption: 'If TCS is on your list, put one AI or data project on your resume that you can explain in two minutes.',
    tags: ['TCS', 'FresherHiring'],
    source: FPJ,
    cta: { label: 'See latest jobs', href: '/jobs' },
  },
  {
    id: 'skill-github-projects',
    kind: 'skills',
    slides: ['3 free GitHub repos for your **next project**', '**project-based-learning**: step-by-step projects, sorted by language', '**build-your-own-x**: make your own Git, database or game', '**developer-roadmap**: what to learn, in what order'],
    caption: 'Pick one project and finish it. One project you can explain beats five you copied. All three names work in GitHub search.',
    tags: ['GitHub', 'Projects'],
    source: { label: 'Open project-based-learning', url: 'https://github.com/practical-tutorials/project-based-learning' },
  },
  {
    id: 'quiz-train',
    kind: 'assessment',
    slides: ['A **120 m** train runs at **54 km/h**. How long does it take to cross a **180 m** platform?'],
    caption: 'Speed and distance questions are common in aptitude rounds. Try it in 30 seconds.',
    tags: ['Aptitude', 'Quiz'],
    quiz: { options: ['12 sec', '18 sec', '20 sec', '24 sec'], answer: 2, explain: 'Total distance is 120 + 180 = 300 m. 54 km/h is 15 m/s. 300 ÷ 15 = 20 seconds.' },
    cta: { label: 'Practise aptitude games', href: '/gaming' },
  },
  {
    id: 'tip-bullets',
    kind: 'tips',
    slides: ['Your project line is **too vague**', 'Before: “Worked on a website using React”', 'After: “Built a React attendance app used by 60 classmates; cut manual entry from 20 minutes to 2”', 'Formula: what you built + who used it + what changed'],
    caption: 'Use your own real numbers. If you have none, name the feature you built and the problem it solved.',
    tags: ['ResumeTips', 'Freshers'],
    cta: { label: 'Check my resume score', href: '/score-checker' },
  },
  {
    id: 'skill-claude-skills',
    kind: 'skills',
    slides: ['What is a **Claude skill**?', 'A folder with one file, **SKILL.md**, that teaches AI how you want a job done', 'Write the steps once. The AI follows them every time', 'Skills are an **open standard**, so other AI tools can use them too'],
    caption: 'Start with Anthropic’s own examples: PDF, Word, Excel, PowerPoint and web testing skills. Read what a skill does before you install one from a stranger.',
    tags: ['ClaudeSkills', 'AITools'],
    source: { label: 'Open anthropics/skills on GitHub', url: 'https://github.com/anthropics/skills' },
  },
  {
    id: 'one-resume-or-many',
    kind: 'discussion',
    slides: ['**One resume** for every job, or a new one for each?'],
    caption: 'Pick a side, then send it to a friend who disagrees.',
    tags: ['ThisOrThat'],
    quiz: { options: ['One for all', 'One per job'], explain: 'Our take: keep one master resume, and change the summary, skills and top project for each job. It takes about 15 minutes.' },
    cta: { label: 'How to do it in 15 minutes', href: '/blog/tailor-resume-to-job-description-in-15-minutes' },
  },
  {
    id: 'infosys-20000',
    kind: 'news',
    stat: '20,000',
    slides: ['freshers: Infosys keeps its **hiring target**', '8,000 graduates joined in the September quarter', 'The target runs till March 2027'],
    caption: 'This is the company-wide plan for the year. Apply only through the Infosys careers site or your college. Nobody should ask you for money.',
    tags: ['Infosys', 'FresherHiring'],
    source: FPJ,
  },
  {
    id: 'skill-genai-course',
    kind: 'skills',
    stat: '21',
    slides: ['free lessons to start building with **Generative AI**', 'Made by **Microsoft**, with Python and TypeScript code', 'Start at any lesson you like'],
    caption: 'Companies keep asking for AI skills. Build one small app from this course and put it on your resume.',
    tags: ['GenerativeAI', 'FreeCourse'],
    source: { label: 'Open the course on GitHub', url: 'https://github.com/microsoft/generative-ai-for-beginners' },
  },
  {
    id: 'oa-two-weeks',
    kind: 'assessment',
    slides: ['Online assessment in **2 weeks**? Do this', 'Week 1: aptitude and reasoning, 1 hour a day, with a timer', 'Week 2: one full mock test a day, then fix the mistakes', 'Day before: check webcam, internet and ID card'],
    caption: 'Save this and start today.',
    tags: ['OnlineAssessment', 'PlacementPrep'],
    cta: { label: 'Read the full plan', href: '/blog/online-assessment-preparation-2-week-plan' },
  },
  {
    id: 'quiz-python-list',
    kind: 'assessment',
    code: true,
    slides: ['a = [1, 2]\nb = a\nb.append(3)\nprint(len(a))'],
    caption: 'Python lists catch many people out. Pick your answer.',
    tags: ['Python', 'Quiz'],
    quiz: { options: ['2', '3', 'Error', 'None'], answer: 1, explain: 'b = a does not copy the list. Both names point to the same list, so it now has 3 items.' },
  },
  {
    id: 'skill-first-contribution',
    kind: 'skills',
    slides: ['Make your **first open source contribution** today', '1. Fork the **first-contributions** repo', '2. Add your name to the list', '3. Open a pull request'],
    caption: 'This teaches you Git the way teams use it. It is practice, so put real fixes on your resume, not this one.',
    tags: ['OpenSource', 'Git'],
    source: { label: 'Open first-contributions on GitHub', url: 'https://github.com/firstcontributions/first-contributions' },
  },
  {
    id: 'tip-about-yourself',
    kind: 'tips',
    slides: ['“Tell me about yourself” in **60 seconds**', 'Present: degree, college and the role you want', 'Past: your best project or internship, with one result', 'Future: why this company'],
    caption: 'Do not repeat your whole resume. Stop at 60 seconds and let them ask.',
    tags: ['InterviewTips'],
    cta: { label: 'See 3 sample answers', href: '/blog/tell-me-about-yourself-for-freshers-sample-answers' },
  },
  {
    id: 'hcltech-freshers',
    kind: 'news',
    stat: '10–11K',
    slides: ['graduates: HCLTech’s **hiring plan** this year', 'Some of them in specialised AI engineering roles'],
    caption: 'The year ends in March 2027.',
    tags: ['HCLTech', 'FresherHiring'],
    source: FPJ,
    cta: { label: 'See latest jobs', href: '/jobs' },
  },
  {
    id: 'skill-make-your-own',
    kind: 'skills',
    slides: ['Make your own **Claude skill** in 3 steps', '1. Create the folder **.claude/skills/review-my-code**', '2. Add **SKILL.md** and write your steps in plain English', '3. In Claude Code, type **/review-my-code**'],
    caption: 'Good first idea: a skill that checks your project for bugs and explains each one. Then you can answer interview questions about it.',
    tags: ['ClaudeCode', 'AITools'],
    source: { label: 'Read the official guide', url: 'https://code.claude.com/docs/en/skills' },
  },
  {
    id: 'service-or-wait',
    kind: 'discussion',
    slides: ['A service company offer **now**, or **wait** for a product company?'],
    caption: 'Which one would you pick? Share it in your class group.',
    tags: ['ThisOrThat', 'FirstJob'],
    quiz: { options: ['Take the offer', 'Wait'], explain: 'Our take: if you have no other offer, take it and keep preparing. Before signing, read the bond, the notice period and the joining date.' },
  },
  {
    id: 'tip-fake-jobs',
    kind: 'tips',
    slides: ['5 signs a job offer is **fake**', '1. They ask for a fee or a laptop deposit', '2. The mail comes from a Gmail address', '3. No interview, instant offer', '4. They ask for your OTP or bank password', '5. The job is not on the company’s own site'],
    caption: 'Lost money? Call 1930 or report at cybercrime.gov.in as soon as you can.',
    tags: ['JobScam', 'StaySafe'],
  },
  {
    id: 'skill-student-pack',
    kind: 'skills',
    slides: ['Student? Get paid developer tools through **GitHub**', 'It is called the **Student Developer Pack**', 'Sign up with your **college proof**'],
    caption: 'Offers change, so check the page for what is included today. Apply while you are still a student.',
    tags: ['GitHub', 'Students'],
    source: { label: 'Open GitHub Education', url: 'https://education.github.com/pack' },
  },
  {
    id: 'skill-interview-plan',
    kind: 'skills',
    slides: ['The free study plan for **software interviews**', '**coding-interview-university** covers data structures, algorithms and system design', 'It is long. Freshers: start with **arrays, strings, hash maps, trees**'],
    caption: 'Do two topics a week and solve five problems on each.',
    tags: ['DSA', 'InterviewPrep'],
    source: { label: 'Open the plan on GitHub', url: 'https://github.com/jwasham/coding-interview-university' },
  },
  {
    id: 'quiz-series',
    kind: 'assessment',
    slides: ['2, 6, 12, 20, 30, ?'],
    caption: 'What comes next?',
    tags: ['Reasoning', 'Quiz'],
    quiz: { options: ['36', '40', '42', '44'], answer: 2, explain: 'The gaps are 4, 6, 8, 10, so the next gap is 12. 30 + 12 = 42.' },
    cta: { label: 'Practise aptitude games', href: '/gaming' },
  },
];

/** Today in India as YYYY-MM-DD. */
export function todayIST(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
}

export function livePosts(posts: FeedPost[], today = todayIST()): FeedPost[] {
  return posts.filter((p) => !p.expires || p.expires >= today);
}

/** The day the launch posts went live. */
const LAUNCH_DATE = '2026-12-11T00:00:00+05:30';

/** "11 Dec 2026", India time; empty when there is no real date. */
export function postDate(p: FeedPost): string {
  const at = new Date(p.date ?? '');
  return Number.isNaN(at.getTime()) ? '' : at.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
}

/** A job, or a post whose link or button opens one of our job pages: both belong under Jobs. */
export const isJobPost = (p: FeedPost) =>
  p.kind === 'job' || [p.cta?.href, p.source?.url].some((url) => /^(https:\/\/(www\.)?primoboostai\.in)?\/jobs\/[^/?#]/.test(url ?? ''));

/** Puts one job after every `every` posts; leftover jobs go last. */
export function mixJobs(posts: FeedPost[], jobs: FeedPost[], every = 3): FeedPost[] {
  const out: FeedPost[] = [];
  const queue = [...jobs];
  posts.forEach((p, i) => {
    out.push(p);
    if ((i + 1) % every === 0 && queue.length) out.push(queue.shift()!);
  });
  return [...out, ...queue];
}

/** The headline as plain text, for sharing, alt text and search engines. */
export function postTitle(p: FeedPost): string {
  const text = p.code ? 'What does this code print?' : p.slides[0];
  return `${p.stat ? `${p.stat} ` : ''}${text}`.split('**').join('');
}

/** How each kind is stored in job_updates. */
export const KIND_TO_CATEGORY: Record<FeedKind, JobUpdateCategory> = {
  news: 'hiring_news',
  job: 'hiring_news',
  skills: 'skill_demand',
  assessment: 'assessment',
  tips: 'career_tips',
  discussion: 'discussion',
};

/** Only web links are used: admin text must never become a javascript: link. */
const webUrl = (url: unknown) => (typeof url === 'string' && /^https?:\/\//i.test(url) ? url : undefined);

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
const texts = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()) : []);

/** The post exactly as the editor saved it, kept to safe values. */
function savedPost(raw: Record<string, unknown>, u: JobUpdate): Omit<FeedPost, 'id'> {
  const source = raw.source as Record<string, unknown> | undefined;
  const cta = raw.cta as Record<string, unknown> | undefined;
  const quiz = raw.quiz as Record<string, unknown> | undefined;
  const sourceUrl = webUrl(source?.url);
  // Our own page (/jobs), or a web link. Not //other-site.com.
  const href = text(cta?.href);
  const ctaHref = href && /^\/(?!\/)/.test(href) ? href : webUrl(href);
  const options = texts(quiz?.options);
  const slides = texts(raw.slides);
  return {
    kind: typeof raw.kind === 'string' && raw.kind in KIND_TO_CATEGORY ? (raw.kind as FeedKind) : 'news',
    label: text(raw.label),
    slides: slides.length ? slides : [u.title],
    caption: text(raw.caption) || u.description,
    tags: texts(raw.tags),
    stat: text(raw.stat),
    code: raw.code === true,
    images: texts(raw.images).filter(webUrl),
    source: sourceUrl ? { label: text(source?.label) || 'Open link', url: sourceUrl } : undefined,
    cta: ctaHref ? { label: text(cta?.label) || 'Open', href: ctaHref } : undefined,
    quiz: options.length > 1
      ? { options, answer: typeof quiz?.answer === 'number' ? quiz.answer : undefined, explain: text(quiz?.explain) || '' }
      : undefined,
    expires: text(raw.expires),
  };
}

/** A post an admin wrote, or their version of a launch post. */
export function fromUpdate(u: JobUpdate): FeedPost {
  const id = text(u.metadata?.replaces) || `u-${u.id}`;
  if (u.metadata?.post && typeof u.metadata.post === 'object') {
    return { ...savedPost(u.metadata.post, u), id, rowId: u.id, date: u.published_at, hidden: u.metadata.hidden === true };
  }
  // Rows made on the older Job Updates admin page.
  const kind = (Object.keys(KIND_TO_CATEGORY) as FeedKind[]).find((k) => KIND_TO_CATEGORY[k] === u.category) || 'news';
  const url = webUrl(u.external_link);
  return {
    id,
    rowId: u.id,
    date: u.published_at,
    kind,
    slides: [u.title],
    caption: u.content && u.content !== u.description ? `${u.description}\n\n${u.content}` : u.description,
    tags: texts(u.metadata?.tags),
    images: [webUrl(u.image_url)].filter((x): x is string => !!x),
    source: url ? { label: u.source_platform ? `Source: ${u.source_platform}` : 'Open link', url } : undefined,
  };
}

/** Admin posts first, then launch posts with any admin edits in their place. */
export function mergePosts(admin: FeedPost[], launch: FeedPost[] = FEED_POSTS): FeedPost[] {
  const launchIds = new Set(launch.map((p) => p.id));
  const edits = new Map(admin.filter((p) => launchIds.has(p.id)).map((p) => [p.id, p]));
  return [...admin.filter((p) => !launchIds.has(p.id)), ...launch.map((p) => edits.get(p.id) || { ...p, date: p.date ?? LAUNCH_DATE })].filter((p) => !p.hidden);
}
