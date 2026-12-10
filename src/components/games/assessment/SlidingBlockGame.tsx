import { useEffect, useMemo, useState } from 'react';
import { Lightbulb, RotateCcw, SkipForward, Unlock } from 'lucide-react';
import { useCountdown, usePersisted } from './hooks';
import { Confirm, GameFrame, Intro, Lesson, Results, Rules } from './shell';
import { primaryBtn, secondaryBtn } from './styles';
import { SlidingBoard } from './SlidingBoard';
import { isSolved, parsePuzzle, solve, type Move, type Piece, type PuzzleDef } from './slidingEngine';
import { SLIDING_LEVELS } from './slidingLevels';

const SECONDS = 6 * 60;
const LEVELS = SLIDING_LEVELS.length;
const LEVEL_POINTS = 100;
const BONUS_POINTS = 50;

interface Solved {
  moves: number;
  min: number;
  /** A hint was used, so no bonus. */
  hinted: boolean;
}

interface Session {
  phase: 'intro' | 'learn' | 'play' | 'done';
  endsAt: number | null;
  level: number;
  variant: number;
  pieces: Piece[];
  moves: number;
  /** A hint was used on this puzzle. */
  hinted: boolean;
  skips: number;
  solved: Solved[];
}

const IDLE: Session = { phase: 'intro', endsAt: null, level: 0, variant: 0, pieces: [], moves: 0, hinted: false, skips: 0, solved: [] };

const defOf = (level: number, variant: number) => SLIDING_LEVELS[level][variant % SLIDING_LEVELS[level].length];
const load = (level: number, variant: number) => ({ level, variant, moves: 0, hinted: false, pieces: parsePuzzle(defOf(level, variant)).pieces });
const anyVariant = () => Math.floor(Math.random() * 3);
const pointsFor = (s: Solved) => LEVEL_POINTS + (s.hinted ? 0 : Math.round(BONUS_POINTS * Math.min(1, s.min / s.moves)));

const DEMO = parsePuzzle({ map: ['...', '@a.', 'Abb'], hole: [2, 1], min: 2 });
const DEMO_STEPS: { text: string; at: Record<string, [number, number]>; sink?: boolean }[] = [
  { text: 'A block is in the way of the red ball.', at: {} },
  { text: 'Drag the block out of the way.', at: { a: [1, 0] } },
  { text: 'Slide the ball into the black hole.', at: { a: [1, 0], '@': [2, 1] } },
  { text: 'Level solved! Grey blocks with screws never move.', at: { a: [1, 0], '@': [2, 1] }, sink: true },
];

function Demo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => (s + 1) % DEMO_STEPS.length), 2000);
    return () => clearInterval(t);
  }, []);
  const { text, at, sink } = DEMO_STEPS[step];
  return (
    <div className="mx-auto max-w-[260px]">
      <SlidingBoard board={DEMO} pieces={DEMO.pieces.map((p) => (at[p.id] ? { ...p, x: at[p.id][0], y: at[p.id][1] } : p))} sinking={sink} />
      <p className="mt-4 min-h-[3.5rem] text-center text-base font-medium text-slate-800">{text}</p>
    </div>
  );
}

const RULES = [
  'Drag the blocks out of the way.',
  'Drag the red ball into the black hole. Grey blocks with screws never move.',
  `Finish ${LEVELS} levels in 6 minutes. Stuck? Tap Hint or Skip.`,
];

const LESSONS: { text: string; def: PuzzleDef }[] = [
  { text: 'Put your finger or mouse on the red ball. Drag it to the black hole.', def: { map: ['@..'], hole: [2, 0], min: 1 } },
  { text: 'A block is in the way. Drag the block down first, then drag the ball.', def: { map: ['@a.', 'B.C'], hole: [2, 0], min: 2 } },
  { text: 'Grey blocks with screws never move. Drag the ball around it: up, right, then down.', def: { map: ['...', '@A.'], hole: [2, 1], min: 1 } },
];

/** Three tiny boards the player solves with a pulsing guide. */
function Learn({ onStart }: { onStart: () => void }) {
  const [step, setStep] = useState(0);
  const [pieces, setPieces] = useState(() => parsePuzzle(LESSONS[0].def).pieces);
  const ready = step >= LESSONS.length;
  const lesson = LESSONS[Math.min(step, LESSONS.length - 1)];
  const board = useMemo(() => parsePuzzle(lesson.def), [lesson]);
  const done = isSolved(board, pieces);

  useEffect(() => {
    if (!done || ready) return;
    const t = setTimeout(() => {
      setStep(step + 1);
      if (step + 1 < LESSONS.length) setPieces(parsePuzzle(LESSONS[step + 1].def).pieces);
    }, 900);
    return () => clearTimeout(t);
  }, [done, ready, step]);

  return (
    <Lesson
      step={step}
      steps={LESSONS.length}
      text={ready ? 'You know how to play!' : done ? 'Well done!' : lesson.text}
      feedback={
        ready && (
          <>
            <p className="mb-4 text-base text-slate-800">The real game has {LEVELS} levels and 6 minutes. Tap Hint if you get stuck.</p>
            <button type="button" className={primaryBtn} onClick={onStart}>
              Start game
            </button>
          </>
        )
      }
    >
      {!ready && (
        <div className="w-full max-w-[17rem] [@media(max-height:500px)]:max-w-[11rem]">
          <SlidingBoard
            key={step}
            board={board}
            pieces={pieces}
            sinking={done}
            hint={done ? null : solve({ ...board, pieces })?.[0]}
            onMove={(id, x, y) => setPieces((ps) => ps.map((p) => (p.id === id ? { ...p, x, y } : p)))}
          />
        </div>
      )}
    </Lesson>
  );
}

export function SlidingBlockGame() {
  const [s, setS] = usePersisted<Session>('pb-game-sliding-v2', IDLE);
  const [askSkip, setAskSkip] = useState(false);
  /** Good only for the position it was worked out for, so any move clears it. */
  const [hint, setHint] = useState<{ move: Move; pieces: Piece[] } | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const playing = s.phase === 'play';
  const board = useMemo(() => parsePuzzle(defOf(s.level, s.variant)), [s.level, s.variant]);
  const won = playing && isSolved(board, s.pieces);
  const seconds = useCountdown(playing ? s.endsAt : null, () => {
    setAskSkip(false);
    setS((p) => ({ ...p, phase: 'done' }));
  });

  const start = () => setS({ ...IDLE, ...load(0, anyVariant()), phase: 'play', endsAt: Date.now() + SECONDS * 1000 });
  const restart = () => setS(IDLE);

  const showHint = () => {
    const move = solve({ ...board, pieces: s.pieces })?.[0];
    if (!move) return;
    setHint({ move, pieces: s.pieces });
    setS((p) => ({ ...p, hinted: true }));
  };

  const onMove = (id: string, x: number, y: number) =>
    setS((p) => {
      const pieces = p.pieces.map((o) => (o.id === id ? { ...o, x, y } : o));
      const def = defOf(p.level, p.variant);
      const moves = p.moves + 1;
      const done = isSolved(parsePuzzle(def), pieces);
      return { ...p, pieces, moves, solved: done ? [...p.solved, { moves, min: def.min, hinted: p.hinted }] : p.solved };
    });

  // The ball drops, the blue "Level Unlocked" screen shows, then the next level loads.
  // Driven by state, so a refresh in the middle carries on from here.
  useEffect(() => {
    if (!won) return;
    setAskSkip(false);
    const show = setTimeout(() => setUnlocked(true), 650);
    const next = setTimeout(
      () => setS((p) => (p.level + 1 < LEVELS ? { ...p, ...load(p.level + 1, anyVariant()) } : { ...p, phase: 'done' })),
      2200,
    );
    return () => {
      clearTimeout(show);
      clearTimeout(next);
      setUnlocked(false);
    };
  }, [won, setS]);

  return (
    <GameFrame
      title="Sliding Blocks"
      description="Free sliding block planning game for placement test practice. Move the blocks and get the red ball into the hole."
      path="/gaming/sliding-blocks"
      seconds={playing ? seconds : null}
      help={
        <>
          <Rules lines={RULES} />
          <p className="mt-4 text-base text-slate-700">Fewer moves earn a bigger bonus. A hint removes the bonus for that level.</p>
        </>
      }
      status={
        playing && (
          <span className="whitespace-nowrap text-base font-semibold">
            Level {s.level + 1} / {LEVELS}
          </span>
        )
      }
      onRestart={restart}
    >
      {s.phase === 'intro' && (
        <Intro
          heading="Get the red ball into the black hole"
          lines={RULES}
          demo={<Demo />}
        >
          <button type="button" className={primaryBtn} onClick={() => setS({ ...IDLE, phase: 'learn' })}>
            Learn to play
          </button>
          <button type="button" className={secondaryBtn} onClick={start}>
            Start game
          </button>
        </Intro>
      )}

      {s.phase === 'learn' && <Learn onStart={start} />}

      {playing && (
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center gap-4 px-4 py-4 [--chrome:180px] sm:py-6 [@media(max-width:350px)]:[--chrome:235px] [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:justify-center [@media(max-height:500px)]:gap-8 [@media(max-height:500px)]:py-2 [@media(max-height:500px)]:[--chrome:84px]">
          <div className="w-full" style={{ maxWidth: `min(100%, ${board.cols * 88}px, calc((100dvh - var(--chrome)) * ${board.cols / board.rows}))` }}>
            <SlidingBoard key={`${s.level}-${s.variant}`} board={board} pieces={s.pieces} onMove={onMove} hint={hint?.pieces === s.pieces ? hint.move : null} sinking={won} />
          </div>
          <div className="flex w-full max-w-md flex-wrap items-center justify-between gap-2 [@media(max-height:500px)]:w-auto [@media(max-height:500px)]:flex-col [@media(max-height:500px)]:gap-4">
            <div className="whitespace-nowrap rounded-xl bg-slate-100 px-3 py-2 text-base sm:px-4 text-slate-700" aria-live="polite">
              Moves <span className="ml-1 text-lg font-bold tabular-nums text-slate-900">{s.moves}</span>
            </div>
            <div className="flex gap-2">
              <button type="button" className={`${secondaryBtn} !px-4`} disabled={won} onClick={showHint}>
                <Lightbulb className="h-5 w-5" /> Hint
              </button>
              <button
                type="button"
                aria-label="Reset this puzzle"
                className={`${secondaryBtn} !px-4`}
                disabled={won || s.moves === 0}
                onClick={() => setS((p) => ({ ...p, ...load(p.level, p.variant) }))}
              >
                <RotateCcw className="h-5 w-5" /> <span className="hidden sm:inline">Reset</span>
              </button>
              <button type="button" className={`${primaryBtn} !px-4`} disabled={won} onClick={() => setAskSkip(true)}>
                Skip <SkipForward className="hidden h-5 w-5 sm:block" />
              </button>
            </div>
          </div>
        </div>
      )}

      {playing && unlocked && (
        <div role="status" className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-blue-700 text-white">
          <Unlock className="h-16 w-16 animate-scale-in" aria-hidden="true" />
          <div className="mt-4 text-3xl font-bold sm:text-4xl">{s.level + 1 < LEVELS ? 'Level Unlocked' : 'All levels complete'}</div>
          {s.level + 1 < LEVELS && <div className="mt-1 text-lg text-blue-100">Level {s.level + 2}</div>}
        </div>
      )}

      {askSkip && (
        <Confirm
          title="Skip this puzzle?"
          body="You will get a different puzzle at the same level. The clock keeps running."
          action="Skip"
          onConfirm={() => setS((p) => ({ ...p, ...load(p.level, p.variant + 1), skips: p.skips + 1 }))}
          onClose={() => setAskSkip(false)}
        />
      )}

      {s.phase === 'done' && (
        <Results
          heading={s.solved.length === LEVELS ? 'All levels complete' : 'Time is up'}
          score={s.solved.reduce((t, r) => t + pointsFor(r), 0)}
          outOf={LEVELS * (LEVEL_POINTS + BONUS_POINTS)}
          stats={[
            ['Levels solved', `${s.solved.length} / ${LEVELS}`],
            ['Moves used', String(s.solved.reduce((t, r) => t + r.moves, 0))],
            ['Fewest possible', String(s.solved.reduce((t, r) => t + r.min, 0))],
            ['Skips', String(s.skips)],
          ]}
          onRestart={start}
        >
          {s.solved.length > 0 && (
            <table className="w-full text-left text-base text-slate-800">
              <thead>
                <tr className="border-b border-slate-300 text-sm text-slate-600">
                  <th className="py-2 font-semibold">Level</th>
                  <th className="py-2 text-right font-semibold">Your moves</th>
                  <th className="py-2 text-right font-semibold">Fewest</th>
                  <th className="py-2 text-right font-semibold">Points</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {s.solved.map((r, i) => (
                  <tr key={i} className="border-b border-slate-200">
                    <td className="py-2.5">{i + 1}</td>
                    <td className="py-2.5 text-right">{r.moves}</td>
                    <td className="py-2.5 text-right">{r.min}</td>
                    <td className="py-2.5 text-right font-semibold">
                      {pointsFor(r)}
                      {r.hinted && <span className="block text-sm font-normal text-slate-600">hint used</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Results>
      )}
    </GameFrame>
  );
}
