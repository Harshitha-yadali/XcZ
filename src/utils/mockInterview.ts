// Pure logic for the practice interview: question plan, session state machine,
// STAR heuristic, AI-feedback parsing, score aggregation and autosave.
// No React, no network — everything here is unit-tested.

export type InterviewType = 'hr' | 'technical' | 'behavioral' | 'mixed';
export type Level = 'fresher' | 'experienced';
export type QuestionKind = 'intro' | 'hr' | 'technical' | 'behavioral';
export type QuestionCount = 5 | 8 | 10;

export interface InterviewSetup {
  role: string;
  company: string;
  level: Level;
  type: InterviewType;
  count: QuestionCount;
  timerSeconds: number | null;
  context: string; // optional pasted resume / job description
}

export interface PlannedQuestion {
  id: string;
  kind: QuestionKind;
  text: string;
}

export interface StarCheck {
  situation: boolean;
  task: boolean;
  action: boolean;
  result: boolean;
  note: string;
}

export interface CategoryScores {
  communication: number;
  structure: number;
  relevance: number;
  confidence: number;
}

export interface AnswerFeedback {
  score: number; // 1-10
  strengths: string[];
  improvements: string[];
  starCheck: StarCheck | null;
  betterAnswerExample: string;
  followUpQuestion: string | null;
  categories: CategoryScores;
}

export interface FollowUp {
  question: string;
  answer: string;
  feedback: AnswerFeedback | null;
}

export interface QuestionResult {
  answer: string;
  skipped: boolean;
  feedback: AnswerFeedback | null;
  timeSpentSeconds: number;
  followUp: FollowUp | null;
}

export type Phase = 'setup' | 'answering' | 'feedback' | 'followup' | 'report';

export interface SessionState {
  version: 1;
  phase: Phase;
  setup: InterviewSetup | null;
  questions: PlannedQuestion[];
  index: number;
  results: (QuestionResult | null)[];
  draft: string;
  startedAt: number;
  savedToAccount: boolean;
  summary: { summary: string; practice: string[] } | null;
}

export const CATEGORY_LABELS: Record<keyof CategoryScores, string> = {
  communication: 'Communication & clarity',
  structure: 'Structure',
  relevance: 'Technical depth & relevance',
  confidence: 'Confidence',
};

// ---------------------------------------------------------------------------
// Question plan
// ---------------------------------------------------------------------------

const KIND_ORDER: Record<InterviewType, QuestionKind[]> = {
  hr: ['hr'],
  technical: ['technical'],
  behavioral: ['behavioral'],
  mixed: ['technical', 'behavioral', 'technical', 'hr'],
};

/** Question 1 is always an intro; the rest cycle through the type's kinds. */
export function planKinds(type: InterviewType, count: number): QuestionKind[] {
  const cycle = KIND_ORDER[type];
  const kinds: QuestionKind[] = ['intro'];
  for (let i = 0; kinds.length < count; i += 1) kinds.push(cycle[i % cycle.length]);
  return kinds;
}

type Track = 'software' | 'data' | 'general';

export function roleTrack(role: string): Track {
  const r = role.toLowerCase();
  if (/data|analyst|analytics|machine learning|\bml\b|\bai\b|scientist/.test(r)) return 'data';
  if (/software|developer|engineer|sde|programmer|frontend|front-end|backend|back-end|full ?stack|web|java|python|react|devops|cloud|\bqa\b|test/.test(r)) return 'software';
  return 'general';
}

const fill = (t: string, s: InterviewSetup) =>
  t.replace(/\{role\}/g, s.role.trim() || 'this')
    .replace(/\{company\}/g, s.company.trim() || 'our company');

const BANK: Record<Level, Record<Exclude<QuestionKind, 'technical'>, string[]>> = {
  fresher: {
    intro: [
      'Tell me about yourself — your education, a project or internship you are proud of, and why you want to start your career as a {role}.',
    ],
    hr: [
      'Why do you want to join {company} as a {role}?',
      'What are your two biggest strengths, and one weakness you are actively working on?',
      'Where do you see yourself three years after joining?',
      'Why should we hire you over other freshers with a similar degree?',
      'How do you handle pressure, for example during exams or project deadlines?',
      'Are you comfortable relocating or working in shifts if the role needs it? Why?',
    ],
    behavioral: [
      'Tell me about a time you worked in a team on a college project and there was a disagreement. What did you do?',
      'Describe a mistake or failure from college or an internship. What did you learn from it?',
      'Tell me about a time you had to learn a new skill or tool quickly to finish something.',
      'Describe a situation where you took the initiative without being asked.',
      'Tell me about a time you had a tight deadline. How did you plan and what was the outcome?',
    ],
  },
  experienced: {
    intro: [
      'Walk me through your career so far and the experience that makes you a strong fit for this {role} role.',
    ],
    hr: [
      'Why are you looking for a change from your current role?',
      'Why do you want to join {company}?',
      'What are your salary expectations, and how did you arrive at that number?',
      'What is your notice period, and how would you hand over your current work?',
      'What kind of work environment and manager help you do your best work?',
    ],
    behavioral: [
      'Tell me about a time you disagreed with your manager or a senior. How did you handle it?',
      'Describe a project that did not go as planned. What did you do and what was the result?',
      'Tell me about a time you led an initiative or mentored someone.',
      'Describe a time you had to deal with a difficult stakeholder or client.',
      'Tell me about the achievement you are most proud of in your current or last job.',
    ],
  },
};

const TECH_BANK: Record<Track, Record<Level, string[]>> = {
  software: {
    fresher: [
      'Explain the difference between an array and a linked list. When would you use each?',
      'What are the four pillars of object-oriented programming? Give a small example of one.',
      'What is the difference between SQL JOIN types — INNER, LEFT and RIGHT?',
      'Walk me through one project from your resume: the tech stack, your part, and one problem you solved.',
      'What happens, step by step, when you type a URL into the browser and press Enter?',
      'How would you find duplicate numbers in a list? What is the time complexity of your approach?',
    ],
    experienced: [
      'Describe the architecture of a system you built or maintained. What trade-offs did you make?',
      'How do you approach debugging a production issue you cannot reproduce locally?',
      'How would you design a URL shortener? Cover storage, scaling and collisions.',
      'How do you ensure code quality in your team — reviews, tests, CI?',
      'Explain a performance problem you fixed. How did you measure it before and after?',
    ],
  },
  data: {
    fresher: [
      'What is the difference between WHERE and HAVING in SQL?',
      'Explain mean, median and mode. When is the median a better measure than the mean?',
      'How would you handle missing values in a dataset?',
      'Walk me through a data project from your resume: the data, your analysis, and what you found.',
      'What is the difference between supervised and unsupervised learning? Give an example of each.',
    ],
    experienced: [
      'Describe an analysis or model you built that changed a business decision.',
      'How do you validate that a dashboard or report is showing correct numbers?',
      'How would you design an A/B test for a new feature? What would you measure?',
      'Explain overfitting and the steps you take to prevent it.',
      'How do you explain a technical finding to a non-technical stakeholder?',
    ],
  },
  general: {
    fresher: [
      'Explain an important concept from your degree that is relevant to the {role} role, as if to a new teammate.',
      'Which tools or software would you use day to day as a {role}, and how comfortable are you with them?',
      'Walk me through a project or internship from your resume: the goal, your part, and the result.',
      'How would you prioritise your work if you were given three urgent tasks on your first day?',
      'What do you think are the key skills needed to succeed as a {role}?',
    ],
    experienced: [
      'Walk me through how you would approach your first 90 days as a {role} at {company}.',
      'Describe a process you improved in your current role. How did you measure the improvement?',
      'Which tools and methods do you rely on most as a {role}, and why?',
      'Tell me about the most complex problem you solved in your field.',
      'How do you stay up to date with changes in your field?',
    ],
  },
};

/** Static, deterministic question plan. Used as the fallback and to fill AI gaps. */
export function buildQuestionPlan(setup: InterviewSetup, seed = 0): PlannedQuestion[] {
  const used: Record<string, number> = {};
  return planKinds(setup.type, setup.count).map((kind, i) => {
    const pool = kind === 'technical'
      ? TECH_BANK[roleTrack(setup.role)][setup.level]
      : BANK[setup.level][kind];
    const n = used[kind] ?? 0;
    used[kind] = n + 1;
    return { id: `q${i + 1}`, kind, text: fill(pool[(seed + n) % pool.length], setup) };
  });
}

// ---------------------------------------------------------------------------
// STAR heuristic
// ---------------------------------------------------------------------------

const STAR_CUES = {
  situation: /\b(when|during|while|in my (?:college|final|second|third|internship|project|team|previous|last|current)|at (?:college|my|our)|last (?:year|semester|month)|semester|internship|hackathon|project)\b/i,
  task: /\b(my (?:role|task|job|responsibility|goal)|i was (?:responsible|asked|supposed|assigned)|i had to|we had to|needed to|the goal was|our goal|target was|challenge was)\b/i,
  action: /\b(i (?:built|created|decided|implemented|designed|organi[sz]ed|led|wrote|spoke|talked|suggested|proposed|fixed|learned|learnt|started|planned|divided|set up|reached out|took|made|used|analy[sz]ed|developed|coded|tested|explained|asked|convinced|scheduled)|so i|then i|first,? i)\b/i,
  result: /\b(as a result|result(?:ed)?|outcome|finally|in the end|eventually|improved|reduced|increased|saved|achieved|won|completed|delivered|got selected|led to|learned that|learnt that|which helped|this helped)\b|\d+\s?%/i,
};

export function starHeuristic(answer: string): StarCheck {
  const c = {
    situation: STAR_CUES.situation.test(answer),
    task: STAR_CUES.task.test(answer),
    action: STAR_CUES.action.test(answer),
    result: STAR_CUES.result.test(answer),
  };
  const missing = (Object.keys(c) as (keyof typeof c)[]).filter((k) => !c[k]);
  return {
    ...c,
    note: missing.length === 0
      ? 'All four STAR parts appear in your answer.'
      : `Not clearly present: ${missing.map((m) => m[0].toUpperCase() + m.slice(1)).join(', ')}.`,
  };
}

// ---------------------------------------------------------------------------
// AI JSON parsing
// ---------------------------------------------------------------------------

/** Pull the first JSON object/array out of an AI reply (handles ```json fences and chatter). */
export function extractJson(raw: string): unknown {
  if (!raw) return null;
  const text = raw.replace(/```(?:json)?/gi, '').trim();
  const starts = [text.indexOf('{'), text.indexOf('[')].filter((i) => i >= 0);
  if (starts.length === 0) return null;
  const start = Math.min(...starts);
  const end = text[start] === '{' ? text.lastIndexOf('}') : text.lastIndexOf(']');
  if (end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

const clampScore = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isFinite(n)) return null;
  return Math.min(10, Math.max(1, Math.round(n)));
};

const strList = (v: unknown, max = 4): string[] =>
  Array.isArray(v)
    ? v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map((x) => x.trim()).slice(0, max)
    : [];

/** Validate an AI feedback reply. Returns null when it is unusable (caller shows retry). */
/**
 * The example answer must not hand the candidate made-up results: any number
 * they didn't say themselves becomes [X], for them to fill with a real figure.
 * Years (e.g. 2026) and numbers already in their answer are kept.
 */
export function maskInventedNumbers(example: string, answer: string): string {
  const own = new Set(answer.match(/\d+(?:[.,]\d+)?/g) ?? []);
  return example.replace(/\d+(?:[.,]\d+)?/g, (n) => (own.has(n) || /^(19|20)\d\d$/.test(n) ? n : '[X]'));
}

export function parseFeedback(raw: string, kind: QuestionKind, answer: string): AnswerFeedback | null {
  const obj = extractJson(raw);
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  const o = obj as Record<string, unknown>;
  const score = clampScore(o.score);
  if (score === null) return null;
  const strengths = strList(o.strengths);
  const improvements = strList(o.improvements);
  if (strengths.length === 0 && improvements.length === 0) return null;

  const cat = (o.categories && typeof o.categories === 'object' ? o.categories : {}) as Record<string, unknown>;
  const categories: CategoryScores = {
    communication: clampScore(cat.communication) ?? score,
    structure: clampScore(cat.structure) ?? score,
    relevance: clampScore(cat.relevance) ?? score,
    confidence: clampScore(cat.confidence) ?? score,
  };

  let starCheck: StarCheck | null = null;
  if (kind === 'behavioral') {
    const s = o.starCheck as Record<string, unknown> | undefined;
    starCheck = s && typeof s === 'object' && ['situation', 'task', 'action', 'result'].every((k) => typeof s[k] === 'boolean')
      ? {
          situation: s.situation as boolean,
          task: s.task as boolean,
          action: s.action as boolean,
          result: s.result as boolean,
          note: typeof s.note === 'string' ? s.note : starHeuristic(answer).note,
        }
      : starHeuristic(answer);
  }

  const follow = typeof o.followUpQuestion === 'string' ? o.followUpQuestion.trim() : '';
  return {
    score,
    strengths,
    improvements,
    starCheck,
    betterAnswerExample: typeof o.betterAnswerExample === 'string' ? maskInventedNumbers(o.betterAnswerExample.trim(), answer) : '',
    followUpQuestion: follow.length > 10 ? follow : null,
    categories,
  };
}

/** Validate AI-generated questions against the planned kinds; gaps are filled from the static plan. */
export function mergeAiQuestions(raw: string, plan: PlannedQuestion[]): { questions: PlannedQuestion[]; aiCount: number } {
  const obj = extractJson(raw);
  const arr = Array.isArray(obj) ? obj : (obj && typeof obj === 'object' && Array.isArray((obj as { questions?: unknown }).questions) ? (obj as { questions: unknown[] }).questions : []);
  const texts = arr
    .map((x) => (typeof x === 'string' ? x : x && typeof x === 'object' ? (x as { text?: unknown; question?: unknown }).text ?? (x as { question?: unknown }).question : null))
    .filter((t): t is string => typeof t === 'string' && t.trim().length >= 15 && t.trim().length <= 400)
    .map((t) => t.trim());
  let aiCount = 0;
  const questions = plan.map((q, i) => {
    if (texts[i]) {
      aiCount += 1;
      return { ...q, text: texts[i] };
    }
    return q;
  });
  return { questions, aiCount };
}

// ---------------------------------------------------------------------------
// Score aggregation
// ---------------------------------------------------------------------------

export interface ReportScores {
  overall: number; // 0-100; skipped questions count as 0
  answered: number;
  skipped: number;
  categories: Record<keyof CategoryScores, number | null>; // 0-100, answered questions only
}

export function aggregateScores(results: (QuestionResult | null)[], total = results.length): ReportScores {
  const evaluated = results.filter((r): r is QuestionResult & { feedback: AnswerFeedback } => !!r && !r.skipped && !!r.feedback);
  const skipped = results.filter((r) => r?.skipped).length;
  const sum = evaluated.reduce((a, r) => a + r.feedback.score, 0);
  const keys = Object.keys(CATEGORY_LABELS) as (keyof CategoryScores)[];
  const categories = Object.fromEntries(keys.map((k) => [
    k,
    evaluated.length ? Math.round((evaluated.reduce((a, r) => a + r.feedback.categories[k], 0) / evaluated.length) * 10) : null,
  ])) as ReportScores['categories'];
  return {
    overall: total ? Math.round((sum / total) * 10) : 0,
    answered: evaluated.length,
    skipped,
    categories,
  };
}

/** Top things to practise, taken from the real feedback of the weakest answers. */
export function topPractice(results: (QuestionResult | null)[], n = 3): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const ranked = results
    .filter((r): r is QuestionResult & { feedback: AnswerFeedback } => !!r?.feedback)
    .sort((a, b) => a.feedback.score - b.feedback.score);
  for (const r of ranked) {
    for (const imp of r.feedback.improvements) {
      const key = imp.toLowerCase().slice(0, 40);
      if (!seen.has(key)) {
        seen.add(key);
        out.push(imp);
      }
      if (out.length >= n) return out;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// State machine
// ---------------------------------------------------------------------------

export type SessionAction =
  | { type: 'START'; setup: InterviewSetup; questions: PlannedQuestion[]; now: number }
  | { type: 'SET_DRAFT'; draft: string }
  | { type: 'ANSWERED'; answer: string; feedback: AnswerFeedback; timeSpentSeconds: number }
  | { type: 'SKIP'; timeSpentSeconds: number }
  | { type: 'ASK_FOLLOWUP' }
  | { type: 'FOLLOWUP_ANSWERED'; answer: string; feedback: AnswerFeedback }
  | { type: 'NEXT' }
  | { type: 'MARK_SAVED' }
  | { type: 'SET_SUMMARY'; summary: { summary: string; practice: string[] } }
  | { type: 'RESET' };

export const initialSession = (): SessionState => ({
  version: 1,
  phase: 'setup',
  setup: null,
  questions: [],
  index: 0,
  results: [],
  draft: '',
  startedAt: 0,
  savedToAccount: false,
  summary: null,
});

const advance = (s: SessionState): SessionState =>
  s.index + 1 >= s.questions.length
    ? { ...s, phase: 'report', draft: '' }
    : { ...s, phase: 'answering', index: s.index + 1, draft: '' };

const setResult = (s: SessionState, r: QuestionResult) => {
  const results = s.results.slice();
  results[s.index] = r;
  return results;
};

export function sessionReducer(s: SessionState, a: SessionAction): SessionState {
  switch (a.type) {
    case 'START':
      if (a.questions.length === 0) return s;
      return { ...initialSession(), phase: 'answering', setup: a.setup, questions: a.questions, results: a.questions.map(() => null), startedAt: a.now };
    case 'SET_DRAFT':
      return s.phase === 'answering' || s.phase === 'followup' ? { ...s, draft: a.draft } : s;
    case 'ANSWERED':
      if (s.phase !== 'answering' || !a.answer.trim()) return s;
      return { ...s, phase: 'feedback', draft: '', results: setResult(s, { answer: a.answer.trim(), skipped: false, feedback: a.feedback, timeSpentSeconds: a.timeSpentSeconds, followUp: null }) };
    case 'SKIP':
      if (s.phase !== 'answering') return s;
      return advance({ ...s, results: setResult(s, { answer: '', skipped: true, feedback: null, timeSpentSeconds: a.timeSpentSeconds, followUp: null }) });
    case 'ASK_FOLLOWUP': {
      const r = s.results[s.index];
      if (s.phase !== 'feedback' || !r?.feedback?.followUpQuestion || r.followUp) return s;
      return { ...s, phase: 'followup', draft: '', results: setResult(s, { ...r, followUp: { question: r.feedback.followUpQuestion, answer: '', feedback: null } }) };
    }
    case 'FOLLOWUP_ANSWERED': {
      const r = s.results[s.index];
      if (s.phase !== 'followup' || !r?.followUp || !a.answer.trim()) return s;
      return { ...s, phase: 'feedback', draft: '', results: setResult(s, { ...r, followUp: { ...r.followUp, answer: a.answer.trim(), feedback: a.feedback } }) };
    }
    case 'NEXT':
      if (s.phase === 'followup') {
        // Leaving a follow-up unanswered drops it.
        const r = s.results[s.index];
        return advance({ ...s, results: r ? setResult(s, { ...r, followUp: null }) : s.results });
      }
      return s.phase === 'feedback' ? advance(s) : s;
    case 'SET_SUMMARY':
      return s.phase === 'report' ? { ...s, summary: a.summary } : s;
    case 'MARK_SAVED':
      return { ...s, savedToAccount: true };
    case 'RESET':
      return initialSession();
    default:
      return s;
  }
}

// ---------------------------------------------------------------------------
// Autosave
// ---------------------------------------------------------------------------

export const AUTOSAVE_KEY = 'primoboost.practiceInterview.v1';

export function serializeSession(s: SessionState): string {
  return JSON.stringify(s);
}

export function deserializeSession(raw: string | null): SessionState | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as SessionState;
    if (!s || s.version !== 1 || !Array.isArray(s.questions) || !Array.isArray(s.results)) return null;
    if (!['setup', 'answering', 'feedback', 'followup', 'report'].includes(s.phase)) return null;
    if (s.phase !== 'setup' && (!s.setup || s.questions.length === 0 || s.index < 0 || s.index >= s.questions.length)) return null;
    return { ...initialSession(), ...s };
  } catch {
    return null;
  }
}

export function loadSession(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): SessionState | null {
  try {
    return deserializeSession(storage?.getItem(AUTOSAVE_KEY) ?? null);
  } catch {
    return null;
  }
}

export function saveSession(s: SessionState, storage: Pick<Storage, 'setItem' | 'removeItem'> | undefined = globalThis.localStorage): void {
  try {
    if (s.phase === 'setup') storage?.removeItem(AUTOSAVE_KEY);
    else storage?.setItem(AUTOSAVE_KEY, serializeSession(s));
  } catch {
    // storage full / private mode — the interview still works, it just won't resume after refresh
  }
}
