import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  ArrowRight, CheckCircle2, Circle, Loader2, Mic, MicOff, Printer, RotateCcw, SkipForward,
  Sparkles, Timer, Volume2, VolumeX, AlertTriangle, MessageSquarePlus,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Seo } from '../../seo/Seo';
import {
  sessionReducer, initialSession, loadSession, saveSession, aggregateScores, topPractice, CATEGORY_LABELS,
  type InterviewSetup, type InterviewType, type Level, type QuestionCount, type AnswerFeedback, type CategoryScores,
} from '../../utils/mockInterview';
import { generateQuestions, evaluateAnswer, summarizeInterview, saveInterviewToAccount } from '../../services/mockInterviewService';

// ---------------------------------------------------------------------------
// Web Speech API (feature-detected; Chrome/Edge/Android)
// ---------------------------------------------------------------------------

interface SpeechRecLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}
type SpeechRecCtor = new () => SpeechRecLike;
const getSpeechRec = (): SpeechRecCtor | undefined => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: SpeechRecCtor; webkitSpeechRecognition?: SpeechRecCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
};
const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

const NO_MIC = 'No microphone found. Plug in earphones with a mic, or turn on microphone access for your browser in your computer or phone settings, then tap Speak again. You can type your answer meanwhile.';
const MIC_BLOCKED = 'Microphone is blocked for this site. Tap the lock icon next to the web address, allow Microphone, then tap Speak again. Or type your answer.';

function useDictation(onFinal: (text: string) => void) {
  const Ctor = useMemo(getSpeechRec, []);
  const recRef = useRef<SpeechRecLike | null>(null);
  const finalRef = useRef(onFinal);
  finalRef.current = onFinal;
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [micError, setMicError] = useState<string | null>(null);

  const stop = useCallback(() => {
    recRef.current?.stop();
    recRef.current = null;
    setListening(false);
    setInterim('');
  }, []);

  const start = useCallback(() => {
    if (!Ctor) return;
    if (canSpeak) window.speechSynthesis.cancel(); // don't transcribe the interviewer's voice
    setMicError(null);
    const rec = new Ctor();
    rec.lang = 'en-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let live = '';
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        const r = e.results[i];
        if (r.isFinal) finalRef.current(r[0].transcript.trim());
        else live += r[0].transcript;
      }
      setInterim(live);
    };
    rec.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      if (e.error === 'audio-capture') { setMicError(NO_MIC); return; }
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        setMicError(MIC_BLOCKED);
        // Chrome also says "not-allowed" when the computer has no mic at all; tell the user the real fix.
        navigator.mediaDevices?.enumerateDevices?.()
          .then((d) => { if (!d.some((x) => x.kind === 'audioinput')) setMicError(NO_MIC); })
          .catch(() => {});
        return;
      }
      if (e.error === 'network') { setMicError('Voice input needs a working internet connection. Check it and tap Speak again, or type your answer.'); return; }
      setMicError('Voice input stopped. Tap Speak to continue, or type your answer.');
    };
    // Browsers end recognition after a pause; we just show the mic as off. Never auto-submits.
    rec.onend = () => { setListening(false); setInterim(''); };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setMicError('Could not start voice input. You can type your answer instead.');
    }
  }, [Ctor]);

  useEffect(() => () => recRef.current?.stop(), []);
  return { supported: !!Ctor, listening, interim, micError, start, stop };
}

// ---------------------------------------------------------------------------
// Small UI pieces
// ---------------------------------------------------------------------------

/** Illustrated AI interviewer; the mouth moves while the question is read aloud. */
function InterviewerAvatar({ speaking }: { speaking: boolean }) {
  return (
    <div className="relative h-16 w-16 flex-none sm:h-20 sm:w-20">
      {speaking && <span className="absolute -inset-1 animate-pulse rounded-full ring-4 ring-emerald-400/50" aria-hidden />}
      <svg viewBox="0 0 80 80" className="relative h-full w-full rounded-full bg-gradient-to-br from-emerald-500/30 to-cyan-500/20 ring-2 ring-emerald-400/60" aria-hidden>
        <path d="M14 80c2-16 13-24 26-24s24 8 26 24z" fill="#0f766e" />
        <path d="M33 56l7 9 7-9z" fill="#e2e8f0" />
        <circle cx="40" cy="36" r="17" fill="#d6a77a" />
        <path d="M22 33c0-12 8-19 18-19s18 7 18 19c-3-6-9-9-18-9s-15 3-18 9z" fill="#1e293b" />
        <circle cx="34" cy="36" r="2" fill="#1e293b" />
        <circle cx="46" cy="36" r="2" fill="#1e293b" />
        <ellipse cx="40" cy="45" rx="5" ry="1.5" fill="#7c2d12" className={speaking ? 'origin-center animate-[mouth_0.25s_ease-in-out_infinite_alternate]' : ''} style={{ transformBox: 'fill-box' }} />
      </svg>
      <style>{'@keyframes mouth{from{transform:scaleY(1)}to{transform:scaleY(3)}}'}</style>
    </div>
  );
}

/** Prefer an Indian English voice, then any English one. */
const pickVoice = () => {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang === 'en-IN') || voices.find((v) => v.lang.startsWith('en'));
};

const scoreTone = (n: number) => (n >= 7 ? 'text-emerald-300' : n >= 5 ? 'text-amber-300' : 'text-rose-300');
const card = 'rounded-2xl border border-white/10 bg-slate-900/70 p-4 sm:p-6';
const btnPrimary = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200';
const btnGhost = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300';
const input = 'w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2.5 text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400';

const ErrorBox: React.FC<{ message: string; onRetry?: () => void; busy?: boolean }> = ({ message, onRetry, busy }) => (
  <div role="alert" className="flex flex-col gap-3 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-100 sm:flex-row sm:items-center">
    <AlertTriangle className="h-5 w-5 shrink-0 text-rose-300" aria-hidden />
    <p className="flex-1">{message}</p>
    {onRetry && (
      <button type="button" onClick={onRetry} disabled={busy} className={btnGhost}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <RotateCcw className="h-4 w-4" aria-hidden />} Retry
      </button>
    )}
  </div>
);

const List: React.FC<{ title: string; items: string[]; tone: 'good' | 'fix' }> = ({ title, items, tone }) =>
  items.length === 0 ? null : (
    <div>
      <h4 className={`mb-1 text-sm font-semibold ${tone === 'good' ? 'text-emerald-300' : 'text-amber-300'}`}>{title}</h4>
      <ul className="list-disc space-y-1 pl-5 text-sm text-slate-200">
        {items.map((s, i) => <li key={i}>{s}</li>)}
      </ul>
    </div>
  );

const FeedbackCard: React.FC<{ feedback: AnswerFeedback; title?: string }> = ({ feedback, title = 'Feedback' }) => (
  <section className={`${card} space-y-4`} aria-live="polite">
    <div className="flex items-center justify-between gap-3">
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className={`text-2xl font-bold ${scoreTone(feedback.score)}`}>{feedback.score}<span className="text-sm text-slate-400">/10</span></p>
    </div>
    <List title="What worked" items={feedback.strengths} tone="good" />
    <List title="Improve next time" items={feedback.improvements} tone="fix" />
    {feedback.starCheck && (
      <div>
        <h4 className="mb-2 text-sm font-semibold text-slate-200">STAR check</h4>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(['situation', 'task', 'action', 'result'] as const).map((k) => (
            <div key={k} className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs ${feedback.starCheck![k] ? 'border-emerald-400/30 text-emerald-200' : 'border-white/10 text-slate-400'}`}>
              {feedback.starCheck![k] ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <Circle className="h-4 w-4" aria-hidden />}
              <span className="capitalize">{k}</span><span className="sr-only">{feedback.starCheck![k] ? ' present' : ' missing'}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-400">{feedback.starCheck.note}</p>
      </div>
    )}
    {feedback.betterAnswerExample && (
      <details className="rounded-xl border border-white/10 bg-slate-950/50 p-3">
        <summary className="cursor-pointer text-sm font-medium text-emerald-200">Example of a stronger answer</summary>
        <p className="mt-2 text-xs text-slate-400">This is only an example of structure. Use your own real projects and facts.</p>
        <p className="mt-2 whitespace-pre-line text-sm text-slate-200">{feedback.betterAnswerExample}</p>
      </details>
    )}
  </section>
);

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

const ROLE_SUGGESTIONS = ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Data Analyst', 'Data Scientist', 'Business Analyst', 'QA / Test Engineer', 'Java Developer', 'Python Developer', 'Digital Marketing Executive', 'HR Executive', 'Sales Executive'];
const TYPES: { value: InterviewType; label: string; hint: string }[] = [
  { value: 'mixed', label: 'Mixed', hint: 'Technical + behavioral + HR' },
  { value: 'technical', label: 'Technical', hint: 'Role knowledge and projects' },
  { value: 'behavioral', label: 'Behavioral', hint: '"Tell me about a time…"' },
  { value: 'hr', label: 'HR', hint: 'Motivation, strengths, fit' },
];

const Segmented = <T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string; hint?: string }[]; onChange: (v: T) => void }) => (
  <fieldset>
    <legend className="mb-2 text-sm font-medium text-slate-300">{label}</legend>
    <div className={`grid gap-2 ${options.length > 3 ? 'grid-cols-2 sm:grid-cols-4' : options.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
      {options.map((o) => (
        <label key={String(o.value)} className={`cursor-pointer rounded-xl border px-3 py-2.5 text-sm transition focus-within:ring-2 focus-within:ring-emerald-300 ${value === o.value ? 'border-emerald-400 bg-emerald-400/10 text-white' : 'border-white/10 text-slate-300 hover:bg-white/5'}`}>
          <input type="radio" className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
          <span className="block font-medium">{o.label}</span>
          {o.hint && <span className="block text-xs text-slate-400">{o.hint}</span>}
        </label>
      ))}
    </div>
  </fieldset>
);

const SetupScreen: React.FC<{ onStart: (s: InterviewSetup) => void; busy: boolean }> = ({ onStart, busy }) => {
  const [role, setRole] = useState('');
  const [company, setCompany] = useState('');
  const [level, setLevel] = useState<Level>('fresher');
  const [type, setType] = useState<InterviewType>('mixed');
  const [count, setCount] = useState<QuestionCount>(5);
  const [timer, setTimer] = useState<number>(0);
  const [context, setContext] = useState('');
  const [touched, setTouched] = useState(false);
  const roleError = touched && role.trim().length < 2 ? 'Enter the job role you are preparing for.' : null;

  return (
    <form
      className={`${card} space-y-5`}
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        if (role.trim().length < 2) return;
        onStart({ role: role.trim(), company: company.trim(), level, type, count, timerSeconds: timer || null, context: context.trim() });
      }}
      noValidate
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pi-role" className="mb-1 block text-sm font-medium text-slate-300">Job role *</label>
          <input id="pi-role" list="pi-roles" className={input} value={role} onChange={(e) => setRole(e.target.value)} onBlur={() => setTouched(true)} placeholder="e.g. Software Engineer" aria-invalid={!!roleError} aria-describedby={roleError ? 'pi-role-err' : undefined} />
          <datalist id="pi-roles">{ROLE_SUGGESTIONS.map((r) => <option key={r} value={r} />)}</datalist>
          {roleError && <p id="pi-role-err" className="mt-1 text-xs text-rose-300">{roleError}</p>}
        </div>
        <div>
          <label htmlFor="pi-company" className="mb-1 block text-sm font-medium text-slate-300">Company <span className="text-slate-500">(optional)</span></label>
          <input id="pi-company" className={input} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. TCS, Infosys, Zoho" />
        </div>
      </div>
      <Segmented label="Experience level" value={level} onChange={setLevel} options={[{ value: 'fresher', label: 'Fresher', hint: 'Student / 0-1 yr' }, { value: 'experienced', label: 'Experienced', hint: '1+ years' }]} />
      <Segmented label="Interview type" value={type} onChange={setType} options={TYPES} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Segmented label="Number of questions" value={count} onChange={setCount} options={[{ value: 5 as QuestionCount, label: '5' }, { value: 8 as QuestionCount, label: '8' }, { value: 10 as QuestionCount, label: '10' }]} />
        <div>
          <label htmlFor="pi-timer" className="mb-2 block text-sm font-medium text-slate-300">Timer per question</label>
          <select id="pi-timer" className={input} value={timer} onChange={(e) => setTimer(Number(e.target.value))}>
            <option value={0}>No timer</option>
            <option value={60}>1 minute</option>
            <option value={120}>2 minutes</option>
            <option value={180}>3 minutes</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="pi-context" className="mb-1 block text-sm font-medium text-slate-300">Paste your resume or the job description <span className="text-slate-500">(optional)</span></label>
        <textarea id="pi-context" rows={4} maxLength={4000} className={input} value={context} onChange={(e) => setContext(e.target.value)} placeholder="Questions will be tailored to it. Text only, up to 4000 characters." />
      </div>
      <button type="submit" className={`${btnPrimary} w-full`} disabled={busy}>
        {busy ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Preparing your questions…</> : <>Start practice interview <ArrowRight className="h-5 w-5" aria-hidden /></>}
      </button>
      <p className="text-center text-xs text-slate-500">No camera, no recording. Answer by typing{getSpeechRec() ? ' or speaking' : ''}. Free.</p>
    </form>
  );
};

// ---------------------------------------------------------------------------
// Main flow
// ---------------------------------------------------------------------------

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #practice-report, #practice-report * { visibility: visible !important; color: #111 !important; background: transparent !important; border-color: #ccc !important; box-shadow: none !important; }
  #practice-report { position: absolute; left: 0; top: 0; width: 100%; padding: 16px; }
  #practice-report details > *:not(summary) { display: block !important; }
  .no-print { display: none !important; }
}`;

export const PracticeInterview: React.FC = () => {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(sessionReducer, undefined, () => loadSession() ?? initialSession());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const questionStart = useRef(Date.now());
  const draftRef = useRef(state.draft);
  draftRef.current = state.draft;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(() => { try { return localStorage.getItem('mi_muted') === '1'; } catch { return false; } });

  useEffect(() => saveSession(state), [state]);
  useEffect(() => {
    if (state.phase !== 'setup' && state.phase !== 'report' && state.startedAt) setNotice('Resumed your saved interview.');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dictation = useDictation((text) => {
    if (!text) return;
    const cur = draftRef.current;
    dispatch({ type: 'SET_DRAFT', draft: cur ? `${cur.replace(/\s+$/, '')} ${text}` : text });
  });

  const q = state.questions[state.index];
  const result = state.results[state.index];
  const setup = state.setup;

  const firstIndex = useRef(state.index);
  useEffect(() => { if (state.index !== firstIndex.current) setNotice(null); }, [state.index]);

  // Reset the clock and timer whenever a new question (or follow-up) is shown.
  useEffect(() => {
    if (state.phase !== 'answering' && state.phase !== 'followup') return;
    questionStart.current = Date.now();
    setError(null);
    setRemaining(setup?.timerSeconds ?? null);
    headingRef.current?.focus();
  }, [state.index, state.phase, setup?.timerSeconds]);

  useEffect(() => {
    if (remaining === null || remaining <= 0 || busy) return;
    const t = setTimeout(() => setRemaining((r) => (r === null ? r : r - 1)), 1000);
    return () => clearTimeout(t);
  }, [remaining, busy]);

  const elapsed = () => Math.round((Date.now() - questionStart.current) / 1000);

  const start = async (s: InterviewSetup) => {
    setBusy(true);
    setNotice(null);
    const { questions, source } = await generateQuestions(s);
    if (source === 'fallback') setNotice('AI question generator is busy, so you are getting questions from our standard question bank.');
    setSummaryError(null);
    setSaveNote(null);
    dispatch({ type: 'START', setup: s, questions, now: Date.now() });
    setBusy(false);
  };

  const submit = async () => {
    if (!setup || !q) return;
    const answer = state.draft.trim();
    if (!answer) return;
    dictation.stop();
    setBusy(true);
    setError(null);
    try {
      if (state.phase === 'followup' && result?.followUp) {
        const feedback = await evaluateAnswer(setup, { id: `${q.id}-f`, kind: q.kind, text: result.followUp.question }, answer, true);
        dispatch({ type: 'FOLLOWUP_ANSWERED', answer, feedback });
      } else {
        const feedback = await evaluateAnswer(setup, q, answer);
        dispatch({ type: 'ANSWERED', answer, feedback, timeSpentSeconds: elapsed() });
      }
    } catch (e) {
      console.warn('Practice interview: evaluation failed', e);
      setError('We could not get feedback from the AI right now. Your answer is kept — please retry.');
    } finally {
      setBusy(false);
    }
  };

  const skip = () => {
    dictation.stop();
    if (state.phase === 'followup') dispatch({ type: 'NEXT' });
    else dispatch({ type: 'SKIP', timeSpentSeconds: elapsed() });
  };

  const readAloud = useCallback((text: string) => {
    if (!canSpeak) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-IN';
    try { const voice = pickVoice(); if (voice) u.voice = voice; } catch { /* keep the default voice; never crash the page */ }
    u.rate = 0.95;
    u.onstart = () => setSpeaking(true);
    u.onend = u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
  }, []);

  const stopVoice = () => {
    if (canSpeak) window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    try { localStorage.setItem('mi_muted', next ? '1' : '0'); } catch { /* private mode */ }
    if (next) stopVoice();
  };

  // The interviewer asks each new question (and follow-up) out loud.
  const spokenText = state.phase === 'answering' ? q?.text : state.phase === 'followup' ? result?.followUp?.question : undefined;
  useEffect(() => {
    if (spokenText && !muted) readAloud(spokenText);
    return () => { if (canSpeak) window.speechSynthesis.cancel(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spokenText, state.index, state.phase]);

  const reset = () => {
    dictation.stop();
    if (canSpeak) window.speechSynthesis.cancel();
    setConfirmReset(false);
    setNotice(null);
    setError(null);
    dispatch({ type: 'RESET' });
  };

  // Final report: AI summary + optional save for signed-in users.
  const loadSummary = useCallback(async () => {
    if (!state.setup) return;
    setSummaryError(null);
    try {
      dispatch({ type: 'SET_SUMMARY', summary: await summarizeInterview(state.setup, state.questions, state.results) });
    } catch (e) {
      console.warn('Practice interview: summary failed', e);
      setSummaryError('The AI summary is not available right now. Your scores and feedback below are complete.');
    }
  }, [state.setup, state.questions, state.results]);

  const summaryRequested = useRef(false);
  useEffect(() => {
    if (state.phase !== 'report') { summaryRequested.current = false; return; }
    if (summaryRequested.current || state.summary || state.results.every((r) => !r?.feedback)) return;
    summaryRequested.current = true;
    void loadSummary();
  }, [state.phase, state.results, state.summary, loadSummary]);

  const saving = useRef(false);
  useEffect(() => {
    if (state.phase !== 'report' || !user?.id || !state.setup || state.savedToAccount || saving.current) return;
    saving.current = true;
    saveInterviewToAccount(user.id, state.setup, state.questions, state.results, state.startedAt)
      .then(() => { dispatch({ type: 'MARK_SAVED' }); setSaveNote('Saved to your account.'); })
      .catch((e) => { console.warn('Practice interview: save failed', e); setSaveNote('Could not save this session to your account. You can still print it.'); })
      .finally(() => { saving.current = false; });
  }, [state.phase, state.savedToAccount, state.setup, state.questions, state.results, state.startedAt, user?.id]);

  const scores = useMemo(() => aggregateScores(state.results, state.questions.length), [state.results, state.questions.length]);
  const summary = state.summary;
  const practice = summary?.practice ?? topPractice(state.results);
  const total = state.questions.length;
  const progress = total ? Math.round(((state.index + (state.phase === 'feedback' ? 1 : 0)) / total) * 100) : 0;
  const isLast = state.index + 1 >= total;

  return (
    <>
      <Seo
        title="Free AI Mock Interview Practice for Freshers"
        description="Practice HR, technical and behavioral interview questions for your target role. Answer by typing or voice and get AI feedback on every answer, a STAR check and a final report."
        keywords="AI mock interview, mock interview for freshers, HR interview questions, technical interview practice, behavioral interview STAR, interview feedback, PrimoBoost AI"
        canonicalPath="/mock-interview"
      />
      <style>{PRINT_CSS}</style>
      <main className="min-h-screen bg-slate-950 px-4 pb-16 pt-6 text-slate-100 lg:pl-20">
        <div className="mx-auto w-full max-w-3xl space-y-4">
          <header className="no-print flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300"><Sparkles className="h-3.5 w-3.5" aria-hidden /> Practice interview</p>
              <h1 className="text-2xl font-bold text-white sm:text-3xl">
                {state.phase === 'setup' ? 'AI mock interview' : state.phase === 'report' ? 'Your interview report' : setup?.role}
              </h1>
              {state.phase === 'setup' && <p className="mt-1 text-sm text-slate-400">Pick a role, answer real interview questions one at a time, and get honest feedback on each answer.</p>}
            </div>
            {state.phase !== 'setup' && state.phase !== 'report' && (
              confirmReset ? (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-slate-300">Discard this interview?</span>
                  <button type="button" className={btnGhost} onClick={reset}>Yes, start over</button>
                  <button type="button" className={btnGhost} onClick={() => setConfirmReset(false)}>Cancel</button>
                </div>
              ) : (
                <button type="button" className={btnGhost} onClick={() => setConfirmReset(true)}><RotateCcw className="h-4 w-4" aria-hidden /> Start over</button>
              )
            )}
          </header>

          {notice && <p className="no-print rounded-xl border border-emerald-400/20 bg-emerald-400/5 px-3 py-2 text-sm text-emerald-100" role="status">{notice}</p>}

          {state.phase === 'setup' && <SetupScreen onStart={start} busy={busy} />}

          {(state.phase === 'answering' || state.phase === 'feedback' || state.phase === 'followup') && q && setup && (
            <>
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-400">
                  <span>Question {state.index + 1} of {total}</span>
                  <span className="capitalize">{q.kind === 'intro' ? 'Introduction' : q.kind === 'hr' ? 'HR' : q.kind}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Interview progress">
                  <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>

              <section className={`${card} space-y-3`}>
                <div className="flex items-start gap-3 sm:gap-4">
                  <InterviewerAvatar speaking={speaking} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-emerald-300">AI interviewer{speaking ? ' · speaking…' : ''}</p>
                    <h2 ref={headingRef} tabIndex={-1} className="mt-1 text-lg font-semibold leading-snug text-white focus:outline-none sm:text-xl">{q.text}</h2>
                  </div>
                </div>
                {canSpeak && (state.phase === 'answering' || state.phase === 'followup') && (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={btnGhost} onClick={() => spokenText && readAloud(spokenText)}><Volume2 className="h-4 w-4" aria-hidden /> Repeat question</button>
                    <button type="button" className={btnGhost} onClick={toggleMute} aria-pressed={muted}>
                      {muted ? <VolumeX className="h-4 w-4" aria-hidden /> : <Volume2 className="h-4 w-4" aria-hidden />} {muted ? 'Voice off' : 'Voice on'}
                    </button>
                  </div>
                )}
                {result && !result.skipped && state.phase !== 'answering' && (
                  <div className="rounded-xl bg-slate-950/50 p-3 text-sm text-slate-300">
                    <p className="mb-1 text-xs font-medium text-slate-500">Your answer</p>
                    <p className="whitespace-pre-line">{result.answer}</p>
                  </div>
                )}
              </section>

              {state.phase === 'feedback' && result?.feedback && (
                <>
                  <FeedbackCard feedback={result.feedback} />
                  {result.followUp?.feedback && (
                    <>
                      <section className={`${card} text-sm`}>
                        <p className="text-xs font-medium text-slate-500">Follow-up</p>
                        <p className="font-medium text-white">{result.followUp.question}</p>
                        <p className="mt-2 whitespace-pre-line text-slate-300">{result.followUp.answer}</p>
                      </section>
                      <FeedbackCard feedback={result.followUp.feedback} title="Follow-up feedback" />
                    </>
                  )}
                  <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                    {result.feedback.followUpQuestion && !result.followUp && (
                      <button type="button" className={btnGhost} onClick={() => dispatch({ type: 'ASK_FOLLOWUP' })}><MessageSquarePlus className="h-4 w-4" aria-hidden /> Answer a follow-up question</button>
                    )}
                    <button type="button" className={btnPrimary} onClick={() => dispatch({ type: 'NEXT' })}>
                      {isLast ? 'See my report' : 'Next question'} <ArrowRight className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                </>
              )}

              {(state.phase === 'answering' || state.phase === 'followup') && (
                <section className={`${card} space-y-3`}>
                  {state.phase === 'followup' && result?.followUp && (
                    <p className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-sm text-emerald-50"><span className="font-semibold">Follow-up: </span>{result.followUp.question}</p>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="pi-answer" className="text-sm font-medium text-slate-300">Your answer</label>
                    {remaining !== null && (
                      <span className={`inline-flex items-center gap-1 text-sm tabular-nums ${remaining <= 0 ? 'text-amber-300' : remaining <= 15 ? 'text-amber-200' : 'text-slate-400'}`} aria-live={remaining <= 0 ? 'assertive' : 'off'}>
                        <Timer className="h-4 w-4" aria-hidden />
                        {remaining <= 0 ? "Time's up — wrap up and submit" : `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`}
                      </span>
                    )}
                  </div>
                  <textarea
                    id="pi-answer"
                    ref={textareaRef}
                    rows={7}
                    className={input}
                    value={state.draft}
                    onChange={(e) => dispatch({ type: 'SET_DRAFT', draft: e.target.value })}
                    placeholder={dictation.supported ? 'Type your answer, or tap the mic and speak. You can edit the text before submitting.' : 'Type your answer here.'}
                    disabled={busy}
                  />
                  {dictation.listening && (
                    <p className="text-sm text-emerald-200" aria-live="polite"><span className="mr-1 inline-block h-2 w-2 animate-pulse rounded-full bg-rose-400" aria-hidden />Listening… <span className="italic text-slate-400">{dictation.interim}</span></p>
                  )}
                  {dictation.micError && <p className="text-sm text-amber-200" role="status">{dictation.micError}</p>}
                  {error && <ErrorBox message={error} onRetry={submit} busy={busy} />}
                  <div className="flex flex-wrap items-center gap-2">
                    {dictation.supported && (
                      <button type="button" className={btnGhost} onClick={dictation.listening ? dictation.stop : dictation.start} disabled={busy} aria-pressed={dictation.listening}>
                        {dictation.listening ? <><MicOff className="h-4 w-4" aria-hidden /> Stop mic</> : <><Mic className="h-4 w-4" aria-hidden /> Speak</>}
                      </button>
                    )}
                    <button type="button" className={btnGhost} onClick={skip} disabled={busy}>
                      <SkipForward className="h-4 w-4" aria-hidden /> {state.phase === 'followup' ? 'Skip follow-up' : 'Skip'}
                    </button>
                    <button type="button" className={`${btnPrimary} ml-auto`} onClick={submit} disabled={busy || !state.draft.trim()}>
                      {busy ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Getting feedback…</> : 'Submit answer'}
                    </button>
                  </div>
                </section>
              )}
            </>
          )}

          {state.phase === 'report' && setup && (
            <div id="practice-report" className="space-y-4">
              <section className={`${card} text-center`}>
                <p className="text-sm text-slate-400">{setup.role}{setup.company ? ` · ${setup.company}` : ''} · {setup.level === 'fresher' ? 'Fresher' : 'Experienced'} · {TYPES.find((t) => t.value === setup.type)?.label}</p>
                <p className={`mt-2 text-5xl font-bold ${scoreTone(scores.overall / 10)}`}>{scores.overall}<span className="text-xl text-slate-400">/100</span></p>
                <p className="mt-1 text-sm text-slate-400">{scores.answered} answered · {scores.skipped} skipped (skipped questions count as 0)</p>
                {summary && <p className="mx-auto mt-4 max-w-xl text-sm text-slate-200">{summary.summary}</p>}
              </section>

              {summaryError && <div className="no-print"><ErrorBox message={summaryError} onRetry={() => void loadSummary()} /></div>}

              {scores.answered > 0 && (
                <section className={card}>
                  <h2 className="mb-3 text-lg font-semibold text-white">Category scores</h2>
                  <div className="space-y-3">
                    {(Object.keys(CATEGORY_LABELS) as (keyof CategoryScores)[]).map((k) => (
                      <div key={k}>
                        <div className="mb-1 flex justify-between text-sm"><span className="text-slate-300">{CATEGORY_LABELS[k]}</span><span className={`font-semibold ${scoreTone((scores.categories[k] ?? 0) / 10)}`}>{scores.categories[k]}/100</span></div>
                        <div className="h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${scores.categories[k] ?? 0}%` }} /></div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {practice.length > 0 && (
                <section className={card}>
                  <h2 className="mb-2 text-lg font-semibold text-white">Top things to practise</h2>
                  <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-200">{practice.map((p, i) => <li key={i}>{p}</li>)}</ol>
                </section>
              )}

              <section className={`${card} space-y-3`}>
                <h2 className="text-lg font-semibold text-white">Question by question</h2>
                {state.questions.map((qq, i) => {
                  const r = state.results[i];
                  return (
                    <details key={qq.id} className="rounded-xl border border-white/10 bg-slate-950/40 p-3">
                      <summary className="flex cursor-pointer items-start justify-between gap-3 text-sm">
                        <span className="text-slate-200">Q{i + 1}. {qq.text}</span>
                        <span className={`shrink-0 font-semibold ${r?.feedback ? scoreTone(r.feedback.score) : 'text-slate-500'}`}>{r?.feedback ? `${r.feedback.score}/10` : 'Skipped'}</span>
                      </summary>
                      {r?.feedback && (
                        <div className="mt-3 space-y-3 text-sm">
                          <p className="whitespace-pre-line text-slate-400"><span className="font-medium text-slate-300">You said: </span>{r.answer}</p>
                          <List title="What worked" items={r.feedback.strengths} tone="good" />
                          <List title="Improve" items={r.feedback.improvements} tone="fix" />
                          {r.followUp?.feedback && <p className="text-slate-400">Follow-up “{r.followUp.question}”: <span className={scoreTone(r.followUp.feedback.score)}>{r.followUp.feedback.score}/10</span></p>}
                        </div>
                      )}
                    </details>
                  );
                })}
              </section>

              {saveNote && <p className="no-print text-center text-xs text-slate-400" role="status">{saveNote}</p>}
              <div className="no-print flex flex-col gap-2 sm:flex-row sm:justify-center">
                <button type="button" className={btnGhost} onClick={() => window.print()}><Printer className="h-4 w-4" aria-hidden /> Print / save as PDF</button>
                <button type="button" className={btnPrimary} onClick={reset}><RotateCcw className="h-4 w-4" aria-hidden /> Practise again</button>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
};

export default PracticeInterview;
