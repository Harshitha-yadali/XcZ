import { describe, it, expect } from 'vitest';
import {
  planKinds, buildQuestionPlan, roleTrack, starHeuristic, extractJson, parseFeedback, mergeAiQuestions,
  aggregateScores, topPractice, sessionReducer, initialSession, serializeSession, deserializeSession,
  loadSession, saveSession, AUTOSAVE_KEY,
  type InterviewSetup, type AnswerFeedback, type SessionState,
} from './mockInterview';

const setup = (o: Partial<InterviewSetup> = {}): InterviewSetup => ({
  role: 'Software Engineer', company: '', level: 'fresher', type: 'mixed', count: 5, timerSeconds: null, context: '', ...o,
});

const fb = (score: number, improvements: string[] = ['Add an example']): AnswerFeedback => ({
  score, strengths: ['Clear'], improvements, starCheck: null, betterAnswerExample: '', followUpQuestion: 'Can you tell me more about that project?',
  categories: { communication: score, structure: score, relevance: score, confidence: score },
});

describe('question plan', () => {
  it('starts with an intro and cycles the type kinds', () => {
    expect(planKinds('mixed', 5)).toEqual(['intro', 'technical', 'behavioral', 'technical', 'hr']);
    expect(planKinds('hr', 8)).toHaveLength(8);
    expect(planKinds('behavioral', 10).slice(1).every((k) => k === 'behavioral')).toBe(true);
  });
  it('never asks a fresher about their current role', () => {
    for (const type of ['hr', 'technical', 'behavioral', 'mixed'] as const) {
      const qs = buildQuestionPlan(setup({ type, count: 10 }));
      expect(qs.some((q) => /current (role|job)/i.test(q.text))).toBe(false);
    }
  });
  it('gives experienced candidates different questions', () => {
    expect(buildQuestionPlan(setup({ level: 'experienced' }))[0].text).toMatch(/career/);
  });
  it('fills role/company and has no duplicates', () => {
    const qs = buildQuestionPlan(setup({ type: 'hr', count: 8, company: 'Infosys', role: 'Analyst' }));
    expect(qs.some((q) => q.text.includes('Infosys'))).toBe(true);
    expect(qs.every((q) => !q.text.includes('{'))).toBe(true);
    expect(new Set(qs.slice(0, 7).map((q) => q.text)).size).toBe(7);
  });
  it('picks a technical track from the role', () => {
    expect(roleTrack('Data Analyst')).toBe('data');
    expect(roleTrack('SDE 1')).toBe('software');
    expect(roleTrack('Sales Executive')).toBe('general');
  });
});

describe('starHeuristic', () => {
  it('detects all four parts', () => {
    const s = starHeuristic('During my final year project our team had to ship an app. My role was backend. I built the API and I divided tasks. As a result we delivered on time.');
    expect([s.situation, s.task, s.action, s.result]).toEqual([true, true, true, true]);
  });
  it('flags missing parts', () => {
    const s = starHeuristic('I am a team player.');
    expect(s.result).toBe(false);
    expect(s.note).toMatch(/Result/);
  });
});

describe('AI JSON parsing', () => {
  it('extracts JSON from fenced/chatty replies', () => {
    expect(extractJson('Sure!\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson('nope')).toBeNull();
    expect(extractJson('{broken')).toBeNull();
  });
  it('validates feedback and clamps scores', () => {
    const f = parseFeedback('{"score":14,"strengths":["Named a project"],"improvements":["Say what you did"],"followUpQuestion":"What did you build?"}', 'technical', 'x');
    expect(f?.score).toBe(10);
    expect(f?.categories.communication).toBe(10);
    expect(f?.starCheck).toBeNull();
  });
  it('rejects unusable feedback', () => {
    expect(parseFeedback('{"score":"abc"}', 'hr', 'x')).toBeNull();
    expect(parseFeedback('{"score":5}', 'hr', 'x')).toBeNull();
    expect(parseFeedback('', 'hr', 'x')).toBeNull();
  });
  it('falls back to the STAR heuristic for behavioral answers', () => {
    const f = parseFeedback('{"score":3,"strengths":[],"improvements":["Give a real example"]}', 'behavioral', 'I am good.');
    expect(f?.starCheck?.result).toBe(false);
  });
  it('merges AI questions and fills gaps from the plan', () => {
    const plan = buildQuestionPlan(setup());
    const { questions, aiCount } = mergeAiQuestions('{"questions":[{"text":"Tell me about your B.Tech journey."},"short"]}', plan);
    expect(aiCount).toBe(1);
    expect(questions[0].text).toBe('Tell me about your B.Tech journey.');
    expect(questions[1]).toEqual(plan[1]);
    expect(questions[0].kind).toBe('intro');
  });
});

describe('scores', () => {
  it('aggregates overall with skipped as 0 and categories over answered', () => {
    const r = aggregateScores([
      { answer: 'a', skipped: false, feedback: fb(8), timeSpentSeconds: 1, followUp: null },
      { answer: '', skipped: true, feedback: null, timeSpentSeconds: 1, followUp: null },
    ]);
    expect(r.overall).toBe(40);
    expect(r.categories.communication).toBe(80);
    expect(r.skipped).toBe(1);
    expect(aggregateScores([null]).categories.structure).toBeNull();
  });
  it('top practice comes from the weakest answers, deduped', () => {
    const t = topPractice([
      { answer: 'a', skipped: false, feedback: fb(8, ['Polish']), timeSpentSeconds: 1, followUp: null },
      { answer: 'b', skipped: false, feedback: fb(2, ['Use STAR', 'use star']), timeSpentSeconds: 1, followUp: null },
    ]);
    expect(t).toEqual(['Use STAR', 'Polish']);
  });
});

describe('sessionReducer', () => {
  const start = () => sessionReducer(initialSession(), { type: 'START', setup: setup({ count: 5 }), questions: buildQuestionPlan(setup()).slice(0, 2), now: 1 });
  it('runs answer → feedback → follow-up → next → report', () => {
    let s = start();
    expect(s.phase).toBe('answering');
    expect(sessionReducer(s, { type: 'ANSWERED', answer: '  ', feedback: fb(5), timeSpentSeconds: 1 })).toBe(s);
    s = sessionReducer(s, { type: 'ANSWERED', answer: 'My answer', feedback: fb(5), timeSpentSeconds: 3 });
    expect(s.phase).toBe('feedback');
    s = sessionReducer(s, { type: 'ASK_FOLLOWUP' });
    expect(s.phase).toBe('followup');
    s = sessionReducer(s, { type: 'FOLLOWUP_ANSWERED', answer: 'More', feedback: fb(6) });
    expect(s.results[0]?.followUp?.feedback?.score).toBe(6);
    expect(sessionReducer(s, { type: 'ASK_FOLLOWUP' })).toBe(s); // only one follow-up
    s = sessionReducer(s, { type: 'NEXT' });
    expect(s.index).toBe(1);
    s = sessionReducer(s, { type: 'SKIP', timeSpentSeconds: 0 });
    expect(s.phase).toBe('report');
    expect(s.results[1]?.skipped).toBe(true);
    s = sessionReducer(s, { type: 'SET_SUMMARY', summary: { summary: 'ok', practice: ['x'] } });
    expect(s.summary?.practice).toEqual(['x']);
    expect(deserializeSession(serializeSession(s))?.summary?.summary).toBe('ok');
  });
  it('drops an unanswered follow-up on next', () => {
    let s = sessionReducer(start(), { type: 'ANSWERED', answer: 'A', feedback: fb(5), timeSpentSeconds: 1 });
    s = sessionReducer(sessionReducer(s, { type: 'ASK_FOLLOWUP' }), { type: 'NEXT' });
    expect(s.results[0]?.followUp).toBeNull();
    expect(s.phase).toBe('answering');
  });
});

describe('autosave', () => {
  it('round-trips and rejects junk', () => {
    const s = sessionReducer(initialSession(), { type: 'START', setup: setup(), questions: buildQuestionPlan(setup()), now: 5 });
    expect(deserializeSession(serializeSession(s))).toEqual(s);
    expect(deserializeSession('{bad')).toBeNull();
    expect(deserializeSession(JSON.stringify({ ...s, version: 2 }))).toBeNull();
    expect(deserializeSession(JSON.stringify({ ...s, index: 99 }))).toBeNull();
  });
  it('saves, loads, clears on setup and survives throwing storage', () => {
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
    const s: SessionState = sessionReducer(initialSession(), { type: 'START', setup: setup(), questions: buildQuestionPlan(setup()), now: 5 });
    saveSession(s, store);
    expect(loadSession(store)?.questions).toEqual(s.questions);
    saveSession(initialSession(), store);
    expect(mem.has(AUTOSAVE_KEY)).toBe(false);
    const bad = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => { throw new Error('x'); } };
    expect(loadSession(bad)).toBeNull();
    expect(() => saveSession(s, bad)).not.toThrow();
  });
});

import { maskInventedNumbers } from './mockInterview';
describe('maskInventedNumbers', () => {
  it('replaces numbers the candidate did not give', () => {
    expect(maskInventedNumbers('Build time dropped from 18 to 6 minutes (2026 batch).', 'I fixed our CI pipeline'))
      .toBe('Build time dropped from [X] to [X] minutes (2026 batch).');
  });
  it('keeps numbers from the candidate answer', () => {
    expect(maskInventedNumbers('Served 200 users, up 40%.', 'my app had 200 users')).toBe('Served 200 users, up [X]%.');
  });
});
