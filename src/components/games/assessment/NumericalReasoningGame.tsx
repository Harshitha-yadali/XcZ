import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DataPanel } from './DataPanel';
import { useCountdown, usePersisted } from './hooks';
import { TABS } from './numericalData';
import { ANSWERS, QUESTIONS, type Answer } from './numericalQuestions';
import { Confirm, GameFrame, Intro, Results } from './shell';
import { primaryBtn } from './styles';

const SECONDS = 6 * 60;
const TOTAL = QUESTIONS.length;
const tabLabel = (id: string) => TABS.find((t) => t.id === id)?.label;

interface Session {
  phase: 'intro' | 'play' | 'done';
  endsAt: number | null;
  index: number;
  answers: (Answer | null)[];
  timedOut: boolean;
}

const IDLE: Session = { phase: 'intro', endsAt: null, index: 0, answers: QUESTIONS.map(() => null), timedOut: false };

const EXAMPLES: [string, string][] = [
  ['True', 'The data proves the statement right.'],
  ['False', 'The data proves the statement wrong.'],
  ['Cannot say', 'The data does not tell you enough.'],
];

const Demo = () => (
  <div>
    <div className="rounded-2xl bg-white p-4">
      <div className="text-base font-semibold text-slate-900">Company A sold 40 phones in May and 50 in June.</div>
    </div>
    <dl className="mt-4 space-y-3">
      {[
        ['“Company A sold more phones in June than in May.”', EXAMPLES[0]],
        ['“Company A sold 100 phones in total.”', EXAMPLES[1]],
        ['“Company A will sell more in July.”', EXAMPLES[2]],
      ].map(([statement, [answer, why]]) => (
        <div key={answer}>
          <dt className="text-base text-slate-800">{statement}</dt>
          <dd className="mt-1 text-sm text-slate-700">
            <span className="mr-2 rounded-md bg-blue-700 px-2 py-0.5 font-semibold text-white">{answer}</span>
            {why}
          </dd>
        </div>
      ))}
    </dl>
  </div>
);

export function NumericalReasoningGame() {
  const [s, setS] = usePersisted<Session>('pb-game-numerical-v1', IDLE);
  const [askSubmit, setAskSubmit] = useState(false);
  const playing = s.phase === 'play';
  const submit = (timedOut: boolean) => {
    setAskSubmit(false);
    setS((p) => ({ ...p, phase: 'done', timedOut }));
  };
  const seconds = useCountdown(playing ? s.endsAt : null, () => submit(true));
  const start = () => setS({ ...IDLE, phase: 'play', endsAt: Date.now() + SECONDS * 1000 });
  const go = (index: number) => setS((p) => ({ ...p, index: Math.max(0, Math.min(TOTAL - 1, index)) }));

  const answered = s.answers.filter(Boolean).length;
  const correct = s.answers.filter((a, i) => a === QUESTIONS[i].answer).length;
  const arrow = 'inline-flex shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/15 disabled:opacity-40';

  return (
    <GameFrame
      title="Numerical Reasoning"
      description="Free numerical reasoning test practice. Read tables and charts, then choose True, False or Cannot say."
      path="/gaming/numerical-reasoning"
      seconds={playing ? seconds : null}
      status={
        playing && (
          <div className="flex items-center">
            <button type="button" aria-label="Previous question" className={arrow} disabled={s.index === 0} onClick={() => go(s.index - 1)}>
              <ChevronLeft className="h-6 w-6" />
            </button>
            <span className="whitespace-nowrap text-base font-semibold tabular-nums">
              <span className="hidden sm:inline">Question </span>
              {s.index + 1} / {TOTAL}
            </span>
            <button type="button" aria-label="Next question" className={arrow} disabled={s.index === TOTAL - 1} onClick={() => go(s.index + 1)}>
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>
        )
      }
      onRestart={() => setS(IDLE)}
    >
      {s.phase === 'intro' && (
        <Intro
          heading="Read the data, judge the statement"
          lines={[
            `${TOTAL} statements, 6 minutes for all of them.`,
            'Six data tabs hold the tables and charts you need.',
            'Use only the data shown, not what you know or guess.',
            'You can move around and change answers until you submit.',
            'When time runs out, your answers are sent in for you.',
          ]}
          demo={<Demo />}
        >
          <button type="button" className={primaryBtn} onClick={start}>
            Start test
          </button>
        </Intro>
      )}

      {playing && (
        <div className="mx-auto grid w-full max-w-7xl gap-x-6 gap-y-4 px-3 pb-8 sm:px-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[auto_1fr] lg:py-6">
          <section
            aria-label="Statement"
            className="sticky top-14 z-20 -mx-3 bg-white px-3 pb-3 pt-3 shadow-md sm:-mx-4 sm:px-4 [@media(max-height:500px)]:static [@media(max-height:500px)]:shadow-none lg:static lg:col-start-2 lg:mx-0 lg:rounded-2xl lg:bg-slate-100 lg:p-5 lg:shadow-none"
          >
            <p className="min-h-[3.25rem] text-base font-semibold leading-snug text-slate-900 lg:min-h-[6rem] lg:text-lg">{QUESTIONS[s.index].statement}</p>
            <div className="mt-2 grid grid-cols-3 gap-2 lg:mt-4 lg:grid-cols-1" role="group" aria-label="Your answer">
              {ANSWERS.map((a) => {
                const on = s.answers[s.index] === a;
                return (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setS((p) => ({ ...p, answers: p.answers.map((v, i) => (i === p.index ? a : v)) }))}
                    className={`whitespace-nowrap rounded-xl border-2 px-1 py-2.5 text-base font-semibold [@media(max-width:350px)]:text-sm transition-colors ${on ? 'border-blue-700 bg-blue-700 text-white' : 'border-blue-700 bg-white text-blue-700 hover:bg-blue-50'}`}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
          </section>

          <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <DataPanel />
          </div>

          <section aria-label="Questions" className="lg:col-start-2">
            <div className="mb-2 flex items-center justify-between text-sm text-slate-700">
              <span>
                {answered} answered, {TOTAL - answered} left
              </span>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {QUESTIONS.map((_, i) => {
                const done = s.answers[i] !== null;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Question ${i + 1}, ${done ? 'answered' : 'not answered'}`}
                    aria-current={i === s.index ? 'true' : undefined}
                    onClick={() => go(i)}
                    className={`rounded-lg text-base font-semibold tabular-nums ${done ? 'bg-blue-100 text-blue-900' : 'border border-slate-300 bg-white text-slate-700'} ${i === s.index ? 'ring-2 ring-blue-700 ring-offset-2' : ''}`}
                  >
                    {i + 1}
                    {done && <span aria-hidden="true">✓</span>}
                  </button>
                );
              })}
            </div>
            <button type="button" className={`${primaryBtn} mt-4 w-full`} onClick={() => setAskSubmit(true)}>
              Submit answers
            </button>
          </section>
        </div>
      )}

      {askSubmit && (
        <Confirm
          title="Submit your answers?"
          body={answered === TOTAL ? `You answered all ${TOTAL} questions.` : `You answered ${answered} of ${TOTAL}. ${TOTAL - answered} will be left blank.`}
          action="Submit"
          onConfirm={() => submit(false)}
          onClose={() => setAskSubmit(false)}
        />
      )}

      {s.phase === 'done' && (
        <Results
          heading={s.timedOut ? 'Time is up. Your answers were sent in.' : 'Test complete'}
          score={correct}
          outOf={TOTAL}
          stats={[
            ['Answered', String(answered)],
            ['Not answered', String(TOTAL - answered)],
            ['Correct', String(correct)],
            ['Wrong', String(answered - correct)],
          ]}
          onRestart={start}
        >
          <ol className="space-y-3">
            {QUESTIONS.map((q, i) => {
              const mine = s.answers[i];
              const right = mine === q.answer;
              return (
                <li key={i} className="rounded-2xl border border-slate-200 p-4 text-base">
                  <div className="font-semibold text-slate-900">
                    {i + 1}. {q.statement}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                    <span className={mine === null ? 'text-slate-600' : right ? 'font-semibold text-green-800' : 'font-semibold text-red-800'}>
                      {mine === null ? 'Not answered' : `${right ? 'Correct' : 'Wrong'}: you chose ${mine}`}
                    </span>
                    {!right && <span className="font-semibold text-slate-900">Answer: {q.answer}</span>}
                  </div>
                  <div className="mt-2 text-slate-700">
                    {q.explanation} <span className="text-sm text-slate-600">({tabLabel(q.tab)} tab)</span>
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
