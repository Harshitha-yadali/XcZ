import { useEffect, useId, useState } from 'react';
import { Check, Undo2, X } from 'lucide-react';
import { useCountdown, usePersisted } from './hooks';
import { GameFrame, Intro, Lesson, Results, Rules } from './shell';
import { primaryBtn, secondaryBtn } from './styles';
import { EASY, isDirect, makeSession, PRACTICE, SESSION_PLAN, SHAPE_NAMES, type Cells, type Shape, type ShapePuzzle } from './shapeEngine';

const SECONDS = 5 * 60;
const TOTAL = SESSION_PLAN.length;
const POINTS = 10;
const COLOURS = ['#1d6fe0', '#16a34a', '#f2b705', '#9333ea'];

function ShapeIcon({ shape, striped }: { shape: Shape; striped?: boolean }) {
  const id = useId();
  const paint = {
    fill: striped ? `url(#${id})` : COLOURS[shape],
    stroke: striped ? COLOURS[shape] : 'none',
    strokeWidth: 4,
    strokeLinejoin: 'round' as const,
  };
  return (
    <svg viewBox="0 0 100 100" className="h-3/5 w-3/5" role="img" aria-label={striped ? `${SHAPE_NAMES[shape]}, a guess` : SHAPE_NAMES[shape]}>
      {striped && (
        <pattern id={id} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="14" height="14" fill="#fff" />
          <rect width="7" height="14" fill={COLOURS[shape]} />
        </pattern>
      )}
      {shape === 0 && <path d="M36 8h28v28h28v28H64v28H36V64H8V36h28z" {...paint} />}
      {shape === 1 && <circle cx="50" cy="50" r="42" {...paint} />}
      {shape === 2 && <path d="M50 8 94 88H6z" {...paint} />}
      {shape === 3 && <rect x="12" y="12" width="76" height="76" rx="8" {...paint} />}
    </svg>
  );
}

interface GridProps {
  puzzle: ShapePuzzle;
  guesses: Cells;
  selected: number | null;
  /** The answer that was given, while its tick or cross shows. */
  picked: Shape | null;
  onSelect?: (cell: number) => void;
}

function ShapeGrid({ puzzle, guesses, selected, picked, onSelect }: GridProps) {
  return (
    <div className="grid gap-1.5 sm:gap-2 rounded-2xl bg-slate-200 p-2 sm:p-3" style={{ gridTemplateColumns: `repeat(${puzzle.n}, minmax(0, 1fr))` }}>
      {puzzle.given.map((given, i) => {
        const face = 'flex aspect-square w-full items-center justify-center rounded-[16%] !min-w-0 !min-h-0';
        if (given !== null) {
          return (
            <div key={i} className={`${face} bg-white`}>
              <ShapeIcon shape={given} />
            </div>
          );
        }
        const target = i === puzzle.target;
        const at = `row ${Math.floor(i / puzzle.n) + 1}, column ${(i % puzzle.n) + 1}`;
        const guess = guesses[i];
        const right = picked === puzzle.answer;
        const ring = selected === i ? 'ring-4 ring-blue-600' : '';
        const tone =
          target && picked !== null
            ? right
              ? 'bg-green-100 ring-4 ring-green-600'
              : 'bg-red-100 ring-4 ring-red-600'
            : `${target ? 'bg-blue-100' : 'bg-slate-50'} ${ring}`;
        const label = target ? `Question mark, ${at}` : `Blank cell, ${at}${guess !== null ? `, your guess is ${SHAPE_NAMES[guess]}` : ''}`;
        const content =
          target && picked !== null ? (
            <>
              <ShapeIcon shape={picked} />
              {onSelect && (
                <span className={`absolute right-1 top-1 rounded-full p-0.5 text-white ${right ? 'bg-green-700' : 'bg-red-700'}`}>
                  {right ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                </span>
              )}
            </>
          ) : target ? (
            <span className="text-3xl font-bold text-blue-700 sm:text-4xl">?</span>
          ) : (
            guess !== null && <ShapeIcon shape={guess} striped />
          );
        return onSelect ? (
          <button
            key={i}
            type="button"
            disabled={picked !== null}
            aria-pressed={selected === i}
            aria-label={label}
            className={`${face} relative ${tone}`}
            onClick={() => onSelect(i)}
          >
            {content}
          </button>
        ) : (
          <div key={i} className={`${face} relative ${tone}`}>
            {content}
          </div>
        );
      })}
    </div>
  );
}

const explain = (p: ShapePuzzle) =>
  isDirect(p)
    ? `The row and column of the question mark already show every shape except the ${SHAPE_NAMES[p.answer]}.`
    : `Every way of filling the grid with the given shapes puts a ${SHAPE_NAMES[p.answer]} here.`;

const blank = (p: ShapePuzzle): Cells => p.given.map(() => null);

interface PlayProps {
  puzzle: ShapePuzzle;
  history: Cells[];
  picked: Shape | null;
  onHistory: (h: Cells[]) => void;
  onAnswer: (s: Shape) => void;
}

/** Grid, undo and the blue answer strip. Used for both the practice example and the timed questions. */
function PlayArea({ puzzle, history, picked, onHistory, onAnswer }: PlayProps) {
  const [selected, setSelected] = useState(puzzle.target);
  const guesses = history[history.length - 1] ?? blank(puzzle);
  const answering = selected === puzzle.target;

  const choose = (shape: Shape) => {
    if (picked !== null) return;
    if (answering) onAnswer(shape);
    else if (guesses[selected] !== shape) onHistory([...history, guesses.map((g, i) => (i === selected ? shape : g))]);
  };

  return (
    <div className="w-full max-w-[max(17rem,min(28rem,calc(100dvh-270px)))] [@media(max-height:500px)]:flex [@media(max-height:500px)]:max-w-none [@media(max-height:500px)]:items-center [@media(max-height:500px)]:gap-4">
      <div className="[@media(max-height:500px)]:w-[calc(100dvh-90px)] [@media(max-height:500px)]:shrink-0">
        <ShapeGrid puzzle={puzzle} guesses={guesses} selected={picked === null ? selected : null} picked={picked} onSelect={setSelected} />
      </div>
      <div className="mt-4 rounded-2xl [@media(max-height:500px)]:mt-0 [@media(max-height:500px)]:flex-1 bg-blue-700 p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="pl-1 text-sm font-medium text-white sm:text-base" aria-live="polite">
            {answering ? 'Pick the shape for the ? cell' : 'Place a guess in the blank cell'}
          </span>
          <button
            type="button"
            disabled={history.length === 0 || picked !== null}
            onClick={() => onHistory(history.slice(0, -1))}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-white hover:bg-white/15 disabled:opacity-50"
          >
            <Undo2 className="h-4 w-4" /> Undo
          </button>
        </div>
        <div className="flex justify-center gap-3">
          {Array.from({ length: puzzle.n }, (_, shape) => (
            <button
              key={shape}
              type="button"
              aria-label={answering ? `Answer ${SHAPE_NAMES[shape]}` : `Guess ${SHAPE_NAMES[shape]}`}
              disabled={picked !== null}
              onClick={() => choose(shape)}
              className="flex aspect-square w-16 items-center justify-center rounded-xl bg-white transition-transform active:scale-95 sm:w-[4.5rem]"
            >
              <ShapeIcon shape={shape} striped={!answering} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const GUESSED: Cells = [null, null, null, null, null, 2, null, null, null];
const DEMO_STEPS: { text: string; guesses: Cells; picked: Shape | null }[] = [
  { text: 'Each row and column has every shape exactly once.', guesses: blank(PRACTICE), picked: null },
  { text: 'The cell above the ? cannot be a plus or a circle. Guess a triangle.', guesses: GUESSED, picked: null },
  { text: 'The last column now needs a plus. That is the answer.', guesses: GUESSED, picked: 0 },
];

function Demo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => (s + 1) % DEMO_STEPS.length), 3000);
    return () => clearInterval(t);
  }, []);
  const { text, guesses, picked } = DEMO_STEPS[step];
  return (
    <div className="mx-auto max-w-[260px]">
      <ShapeGrid puzzle={PRACTICE} guesses={guesses} selected={null} picked={picked} />
      <p className="mt-4 min-h-[5rem] text-center text-base font-medium text-slate-800">{text}</p>
    </div>
  );
}

interface Session {
  phase: 'intro' | 'learn' | 'play' | 'done';
  endsAt: number | null;
  puzzles: ShapePuzzle[];
  answers: Shape[];
  /** Guess boards for the current question; the last one is showing. Undo drops it. */
  history: Cells[];
}

const IDLE: Session = { phase: 'intro', endsAt: null, puzzles: [], answers: [], history: [] };

const RULES = [
  'Every row and every column has each shape once.',
  'Find the shape that goes in the ? cell and tap it in the blue strip.',
  `Answer ${TOTAL} questions in 5 minutes.`,
];

const LESSONS = [
  {
    puzzle: EASY,
    text: 'Look at the top row. Which shape is missing? Tap it in the blue strip.',
    why: 'The top row already has a plus and a circle, so the ? is a triangle.',
  },
  {
    puzzle: PRACTICE,
    text: 'Harder: tap the empty cell above the ? and guess a triangle. Then tap the ? and pick your answer.',
    why: 'The cell above the ? cannot be a plus (already in its row) or a circle (already in its column), so it is a triangle. That leaves a plus for the ?.',
  },
];

/** Two worked questions with no timer. */
function Learn({ onStart }: { onStart: () => void }) {
  const [step, setStep] = useState(0);
  const [history, setHistory] = useState<Cells[]>([]);
  const [picked, setPicked] = useState<Shape | null>(null);
  const [tries, setTries] = useState(0);
  const { puzzle, text, why } = LESSONS[step];
  const right = picked === puzzle.answer;
  const last = step === LESSONS.length - 1;
  const open = (next: number) => {
    setStep(next);
    setHistory([]);
    setPicked(null);
    setTries(tries + 1);
  };
  return (
    <Lesson
      step={step}
      steps={LESSONS.length}
      text={text}
      feedback={
        picked !== null && (
          <>
            <p className="text-base text-slate-800">
              <strong className={right ? 'text-green-800' : 'text-red-800'}>{right ? 'Correct.' : 'Not quite.'}</strong> {why}
            </p>
            <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
              <button type="button" className={right ? secondaryBtn : primaryBtn} onClick={() => open(step)}>
                Try again
              </button>
              <button type="button" className={right ? primaryBtn : secondaryBtn} onClick={last ? onStart : () => open(step + 1)}>
                {last ? 'Start test' : 'Next step'}
              </button>
            </div>
          </>
        )
      }
    >
      <PlayArea key={tries} puzzle={puzzle} history={history} picked={picked} onHistory={setHistory} onAnswer={setPicked} />
    </Lesson>
  );
}

export function ShapeDeductionGame() {
  const [s, setS] = usePersisted<Session>('pb-game-shapes-v2', IDLE);
  /** True for a moment after each answer, while the tick or cross shows. */
  const [judging, setJudging] = useState(false);
  const playing = s.phase === 'play';
  const seconds = useCountdown(playing ? s.endsAt : null, () => setS((p) => ({ ...p, phase: 'done' })));
  const index = Math.min(judging ? s.answers.length - 1 : s.answers.length, TOTAL - 1);
  const finished = playing && s.answers.length >= TOTAL && !judging;

  useEffect(() => {
    if (!judging) return;
    const t = setTimeout(() => setJudging(false), 900);
    return () => clearTimeout(t);
  }, [judging]);

  useEffect(() => {
    if (finished) setS((p) => ({ ...p, phase: 'done' }));
  }, [finished, setS]);

  const reset = (next: Session) => {
    setJudging(false);
    setS(next);
  };
  const start = () => reset({ ...IDLE, phase: 'play', puzzles: makeSession(), endsAt: Date.now() + SECONDS * 1000 });
  const setHistory = (history: Cells[]) => setS((p) => ({ ...p, history }));

  const correct = s.answers.filter((a, i) => a === s.puzzles[i].answer).length;

  return (
    <GameFrame
      title="Shape Deduction"
      description="Free shape grid logic game for placement test practice. Work out the missing shape from the rows and columns."
      path="/gaming/shape-deduction"
      seconds={playing ? seconds : null}
      help={
        <>
          <Rules lines={RULES} />
          <p className="mt-4 text-base text-slate-700">Not sure? Tap a blank cell to note a guess. Undo takes it back. Later grids are 4 × 4 with a fourth shape.</p>
        </>
      }
      status={
        playing && (
          <span className="whitespace-nowrap text-base font-semibold">
            <span className="hidden sm:inline">Question </span>
            {index + 1} / {TOTAL}
          </span>
        )
      }
      onRestart={() => reset(IDLE)}
    >
      {s.phase === 'intro' && (
        <Intro
          heading="Find the missing shape"
          lines={RULES}
          demo={<Demo />}
        >
          <button type="button" className={primaryBtn} onClick={() => reset({ ...IDLE, phase: 'learn' })}>
            Learn to play
          </button>
          <button type="button" className={secondaryBtn} onClick={start}>
            Start test
          </button>
        </Intro>
      )}

      {s.phase === 'learn' && <Learn onStart={start} />}

      {playing && (
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 py-4 sm:py-6 [@media(max-height:500px)]:max-w-2xl [@media(max-height:500px)]:py-2">
          <PlayArea
            key={index}
            puzzle={s.puzzles[index]}
            history={s.history}
            picked={judging ? s.answers[index] : null}
            onHistory={setHistory}
            onAnswer={(shape) => {
              setJudging(true);
              setS((p) => ({ ...p, answers: [...p.answers, shape], history: [] }));
            }}
          />
        </div>
      )}

      {s.phase === 'done' && (
        <Results
          heading={s.answers.length === TOTAL ? 'Test complete' : 'Time is up'}
          score={correct * POINTS}
          outOf={TOTAL * POINTS}
          stats={[
            ['Correct', String(correct)],
            ['Wrong', String(s.answers.length - correct)],
            ['Not reached', String(TOTAL - s.answers.length)],
            ['Accuracy', s.answers.length ? `${Math.round((correct / s.answers.length) * 100)}%` : '–'],
          ]}
          onRestart={start}
        >
          <ol className="grid gap-4 sm:grid-cols-2">
            {s.answers.map((a, i) => {
              const p = s.puzzles[i];
              return (
                <li key={i} className="flex gap-4 rounded-2xl border border-slate-200 p-4">
                  <div className="w-28 shrink-0">
                    <ShapeGrid puzzle={p} guesses={blank(p)} selected={null} picked={a} />
                  </div>
                  <div className="text-sm text-slate-700">
                    <div className="text-base font-semibold text-slate-900">Question {i + 1}</div>
                    <div className={`mt-1 font-semibold ${a === p.answer ? 'text-green-800' : 'text-red-800'}`}>
                      {a === p.answer ? 'Correct' : `You picked ${SHAPE_NAMES[a]}. Answer: ${SHAPE_NAMES[p.answer]}.`}
                    </div>
                    <div className="mt-1">{explain(p)}</div>
                  </div>
                </li>
              );
            })}
          </ol>
        </Results>
      )}
    </GameFrame>
  );
}
