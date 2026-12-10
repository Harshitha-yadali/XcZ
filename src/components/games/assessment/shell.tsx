/** Shared look of the three assessment games: blue header, white page, modal, results. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, HelpCircle, Home, RotateCcw, X } from 'lucide-react';
import { Seo } from '../../../seo/Seo';
import { clock } from './hooks';
import { primaryBtn, secondaryBtn } from './styles';

const iconBtn = 'inline-flex shrink-0 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15';

export function Modal({ title, wide, onClose, children }: { title: string; wide?: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-auto w-[calc(100%-2rem)] rounded-2xl bg-white p-0 text-slate-800 shadow-2xl [color-scheme:light] backdrop:bg-slate-900/60 ${wide ? 'max-w-5xl' : 'max-w-md'}`}
    >
      <div className="p-5 sm:p-6">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="text-xl font-bold text-slate-900">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="-mr-2 -mt-2 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Confirm({ title, body, action, onConfirm, onClose }: { title: string; body: string; action: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-base text-slate-700">{body}</p>
      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className={secondaryBtn} onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className={primaryBtn}
          onClick={() => {
            onClose();
            onConfirm();
          }}
        >
          {action}
        </button>
      </div>
    </Modal>
  );
}

interface FrameProps {
  title: string;
  description: string;
  path: string;
  /** Seconds left while a session runs, otherwise null. */
  seconds: number | null;
  /** Sits in the middle of the header during play, e.g. the level or question number. */
  status?: ReactNode;
  /** Shown by the ? button. */
  help: ReactNode;
  onRestart: () => void;
  children: ReactNode;
}

export function GameFrame({ title, description, path, seconds, status, help, onRestart, children }: FrameProps) {
  const navigate = useNavigate();
  const [ask, setAsk] = useState<'home' | 'restart' | 'help' | null>(null);
  const playing = seconds !== null;
  // A question left open when time runs out must not wipe the results.
  useEffect(() => {
    if (!playing) setAsk(null);
  }, [playing]);
  const low = playing && seconds <= 30;
  const goHome = () => navigate('/gaming');

  return (
    <div className="flex min-h-[100dvh] flex-col bg-white text-slate-800 [color-scheme:light]">
      <Seo title={title} description={description} canonicalPath={path} />
      <header className="sticky top-0 z-30 bg-blue-700 text-white shadow-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-1 px-2 sm:gap-3 sm:px-4">
          <button type="button" aria-label="Back to games" className={iconBtn} onClick={() => (playing ? setAsk('home') : goHome())}>
            <Home className="h-5 w-5" />
          </button>
          <h1 className={`text-base font-semibold text-white sm:text-lg ${playing ? 'sr-only md:not-sr-only' : ''}`}>{title}</h1>
          <div className="flex min-w-0 flex-1 justify-center">{status}</div>
          {playing && (
            <>
              <div
                role="timer"
                aria-label={`Time left ${clock(seconds)}`}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-base font-bold tabular-nums ${low ? 'bg-amber-300 text-slate-900' : 'bg-white text-blue-800'}`}
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
                {clock(seconds)}
              </div>
              <button type="button" aria-label="How to play" className={iconBtn} onClick={() => setAsk('help')}>
                <HelpCircle className="h-5 w-5" />
              </button>
              <button type="button" aria-label="Restart" className={`${iconBtn} !hidden sm:!inline-flex`} onClick={() => setAsk('restart')}>
                <RotateCcw className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      {ask === 'help' && (
        <Modal title="How to play" onClose={() => setAsk(null)}>
          {help}
          <p className="mt-4 text-sm text-slate-600">The clock keeps running while this is open.</p>
          <div className="mt-4 flex flex-col gap-3">
            <button type="button" className={primaryBtn} onClick={() => setAsk(null)}>
              Continue playing
            </button>
            <button type="button" className={secondaryBtn} onClick={() => setAsk('restart')}>
              Start again
            </button>
          </div>
        </Modal>
      )}
      {ask === 'home' && (
        <Confirm title="Leave this game?" body="Your progress is saved, but the timer keeps running." action="Leave" onConfirm={goHome} onClose={() => setAsk(null)} />
      )}
      {ask === 'restart' && (
        <Confirm title="Start again?" body="This clears your progress and takes you back to the start." action="Start again" onConfirm={onRestart} onClose={() => setAsk(null)} />
      )}
    </div>
  );
}

export function Rules({ lines }: { lines: string[] }) {
  return (
    <ol className="space-y-3 text-base text-slate-700">
      {lines.map((l, i) => (
        <li key={l} className="flex gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-700 text-sm font-bold text-white">{i + 1}</span>
          <span className="pt-0.5">{l}</span>
        </li>
      ))}
    </ol>
  );
}

interface LessonProps {
  step: number;
  steps: number;
  /** What to do now. */
  text: string;
  /** Shown once the step is done. */
  feedback?: ReactNode;
  onSkip: () => void;
  children: ReactNode;
}

/** One hands-on tutorial step: what to do on top, the thing to try below. */
export function Lesson({ step, steps, text, feedback, onSkip, children }: LessonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = Boolean(feedback);
  // On a phone the answer can land below the screen, taking its button with it.
  useEffect(() => {
    if (shown) ref.current?.scrollIntoView({ block: 'nearest' });
    else window.scrollTo(0, 0);
  }, [shown]);
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center gap-4 px-4 py-5">
      <div className="w-full rounded-2xl bg-blue-50 p-4 text-center" aria-live="polite">
        <div className="text-sm font-semibold text-blue-800">
          Step {Math.min(step + 1, steps)} of {steps}. No timer, no score.
        </div>
        <p className="mt-1 text-lg font-semibold leading-snug text-slate-900">{text}</p>
      </div>
      {children}
      {feedback && (
        <div ref={ref} role="status" className="w-full scroll-mb-4 rounded-2xl bg-slate-100 p-4 text-center">
          {feedback}
        </div>
      )}
      <button type="button" className="px-4 text-base font-semibold text-blue-700 underline underline-offset-4 hover:text-blue-900" onClick={onSkip}>
        Skip tutorial and start
      </button>
    </div>
  );
}

interface IntroProps {
  heading: string;
  lines: string[];
  demo: ReactNode;
  /** e.g. "Start game". */
  startLabel: string;
  /** Where to remember that this player has been shown the tutorial. */
  seenKey: string;
  onLearn: () => void;
  onStart: () => void;
}

/** Start page of a game. The first Start ever opens the tutorial, so nobody plays without knowing the rules. */
export function Intro({ heading, lines, demo, startLabel, seenKey, onLearn, onStart }: IntroProps) {
  const [seen] = useState(() => {
    try {
      return localStorage.getItem(seenKey) !== null;
    } catch {
      return false;
    }
  });
  const learn = () => {
    try {
      localStorage.setItem(seenKey, '1');
    } catch {
      // Storage blocked: they see the tutorial again next time.
    }
    onLearn();
  };
  return (
    <div className="mx-auto grid w-full max-w-5xl flex-1 content-center items-center gap-8 px-4 py-8 md:grid-cols-2 md:gap-12">
      <div className="order-2 rounded-3xl bg-slate-100 p-5 sm:p-8 md:order-1">{demo}</div>
      <div className="order-1 md:order-2">
        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">{heading}</h2>
        <h3 className="mb-3 mt-4 text-lg font-bold text-blue-800">How to play</h3>
        <Rules lines={lines} />
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button type="button" className={primaryBtn} onClick={seen ? onStart : learn}>
            {startLabel}
          </button>
          {seen && (
            <button type="button" className={secondaryBtn} onClick={learn}>
              Play tutorial
            </button>
          )}
        </div>
        {!seen && <p className="mt-3 text-base text-slate-600">First time? We start with a short practice. No timer, no score.</p>}
      </div>
    </div>
  );
}

interface ResultsProps {
  heading: string;
  score: number;
  outOf: number;
  stats: [string, string][];
  onRestart: () => void;
  children: ReactNode;
}

export function Results({ heading, score, outOf, stats, onRestart, children }: ResultsProps) {
  const navigate = useNavigate();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <div className="rounded-3xl bg-blue-700 p-6 text-center text-white sm:p-8">
        <h2 className="text-lg font-semibold text-white">{heading}</h2>
        <div className="mt-2 text-5xl font-bold tabular-nums sm:text-6xl" data-testid="score">
          {score}
          <span className="text-2xl font-semibold text-blue-100"> / {outOf}</span>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-slate-100 p-4">
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd className="mt-1 text-xl font-bold tabular-nums text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <button type="button" className={primaryBtn} onClick={onRestart}>
          <RotateCcw className="h-5 w-5" /> Play again
        </button>
        <button type="button" className={secondaryBtn} onClick={() => navigate('/gaming')}>
          <Home className="h-5 w-5" /> Back to games
        </button>
      </div>
      <div className="mt-8">{children}</div>
    </div>
  );
}
