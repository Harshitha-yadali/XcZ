/** Shared look of the three assessment games: blue header, white page, modal, results. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Home, RotateCcw, X } from 'lucide-react';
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
  onRestart: () => void;
  children: ReactNode;
}

export function GameFrame({ title, description, path, seconds, status, onRestart, children }: FrameProps) {
  const navigate = useNavigate();
  const [ask, setAsk] = useState<'home' | 'restart' | null>(null);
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
              <button type="button" aria-label="Restart" className={iconBtn} onClick={() => setAsk('restart')}>
                <RotateCcw className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      {ask === 'home' && (
        <Confirm title="Leave this game?" body="Your progress is saved, but the timer keeps running." action="Leave" onConfirm={goHome} onClose={() => setAsk(null)} />
      )}
      {ask === 'restart' && (
        <Confirm title="Start again?" body="This clears your progress and takes you back to the start." action="Start again" onConfirm={onRestart} onClose={() => setAsk(null)} />
      )}
    </div>
  );
}

/** Start page of a game: what it is, the animated demo, and the buttons. */
export function Intro({ heading, lines, demo, children }: { heading: string; lines: string[]; demo: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-5xl flex-1 content-center items-center gap-8 px-4 py-8 md:grid-cols-2 md:gap-12">
      <div className="order-2 rounded-3xl bg-slate-100 p-5 sm:p-8 md:order-1">{demo}</div>
      <div className="order-1 md:order-2">
        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">{heading}</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-base text-slate-700 marker:text-blue-700">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">{children}</div>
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
