import type { JobUpdate, JobUpdateCategory } from '../types/jobs';

/**
 * Launch posts for /career-feed. Admins add new ones with the New post button on
 * that page (job_updates table); they show above these. Every news post names its source.
 */
export type FeedKind = 'news' | 'assessment' | 'tips' | 'discussion' | 'job';

export interface FeedPost {
  id: string;
  kind: FeedKind;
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
}

const FPJ = {
  label: 'Source: Free Press Journal, 26 Oct 2026',
  url: 'https://www.freepressjournal.in/business/indian-it-giants-add-14000-employees-in-q2',
};

export const FEED_POSTS: FeedPost[] = [
  {
    id: 'tcs-nqt-dec-2026',
    kind: 'assessment',
    slides: ['TCS iON NQT: next test reported for **25 December**', 'Apply by **14 December**', 'Open to 2022–2028 passouts with under 2 years of experience'],
    caption: 'PapersAdda reports these dates (checked 1 December). TCS iON lists the eligibility. Confirm the date and fee on the official page before you pay. The test is taken at an exam centre, not at home.',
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
  assessment: 'assessment',
  tips: 'career_tips',
  discussion: 'discussion',
};

/** Only web links are used: admin text must never become a javascript: link. */
const webUrl = (url: unknown) => (typeof url === 'string' && /^https?:\/\//i.test(url) ? url : undefined);

/** A post an admin wrote. */
export function fromUpdate(u: JobUpdate): FeedPost {
  const kind: FeedKind =
    u.category === 'assessment' ? 'assessment' : u.category === 'career_tips' ? 'tips' : u.category === 'discussion' ? 'discussion' : 'news';
  const url = webUrl(u.external_link);
  const stored: unknown[] = Array.isArray(u.metadata?.images) && u.metadata.images.length ? u.metadata.images : [u.image_url];
  return {
    id: `u-${u.id}`,
    kind,
    slides: [u.title],
    caption: u.content && u.content !== u.description ? `${u.description}\n\n${u.content}` : u.description,
    tags: Array.isArray(u.metadata?.tags) ? u.metadata.tags : undefined,
    images: stored.map(webUrl).filter((x): x is string => !!x),
    source: url ? { label: u.source_platform ? `Source: ${u.source_platform}` : 'Open link', url } : undefined,
  };
}
