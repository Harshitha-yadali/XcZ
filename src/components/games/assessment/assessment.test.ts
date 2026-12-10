import { describe, expect, it } from 'vitest';
import { canPlace, isSolved, parsePuzzle, solve } from './slidingEngine';
import { SLIDING_LEVELS } from './slidingLevels';
import { EASY, isDirect, makePuzzle, makeSession, possibleAnswers, PRACTICE, SESSION_PLAN } from './shapeEngine';
import { QUESTIONS } from './numericalQuestions';
import { SHARES, TABS } from './numericalData';

describe('sliding block levels', () => {
  const sizes = [[4, 4], [4, 5], [4, 5], [4, 6], [3, 5], [3, 5], [4, 6], [5, 7], [3, 5], [5, 7]];

  it('has ten levels of three puzzles at the right board sizes', () => {
    expect(SLIDING_LEVELS.map((l) => l.length)).toEqual(Array(10).fill(3));
    SLIDING_LEVELS.forEach((level, i) =>
      level.forEach((def) => expect([def.map[0].length, def.map.length]).toEqual(sizes[i])),
    );
  });

  SLIDING_LEVELS.forEach((level, i) =>
    level.forEach((def, v) =>
      it(`level ${i + 1} puzzle ${v + 1} starts legal and needs exactly ${def.min} moves`, () => {
        const board = parsePuzzle(def);
        expect(board.pieces.filter((p) => p.kind === 'ball')).toHaveLength(1);
        // Pieces must be solid rectangles that fill exactly the cells drawn in the map.
        expect(board.pieces.reduce((t, p) => t + p.w * p.h, 0)).toBe(
          [...def.map.join('')].filter((c) => c !== '.').length,
        );
        board.pieces.forEach((p) => expect(canPlace(board, board.pieces, p, p.x, p.y)).toBe(true));
        expect(isSolved(board, board.pieces)).toBe(false);
        const { x: hx, y: hy } = board.hole;
        const onHole = board.pieces.find((p) => hx >= p.x && hx < p.x + p.w && hy >= p.y && hy < p.y + p.h);
        expect(onHole?.kind).not.toBe('fixed');
        expect(solve(board)).toHaveLength(def.min);
      }, 60_000),
    ),
  );
});

describe('shape deduction', () => {
  it('always has one certain answer, with the planned number of shapes', () => {
    for (let round = 0; round < 20; round++) {
      makeSession().forEach((p, i) => {
        const [n, givens, indirect] = SESSION_PLAN[i];
        expect(p.n).toBe(n);
        expect(p.given[p.target]).toBeNull();
        expect([...possibleAnswers(p.n, p.given, p.target)]).toEqual([p.answer]);
        expect(p.given.filter((g) => g !== null)).toHaveLength(givens);
        if (indirect) expect(isDirect(p)).toBe(false);
      });
    }
  });

  it('the tutorial examples have one answer', () => {
    expect([...possibleAnswers(3, EASY.given, EASY.target)]).toEqual([EASY.answer]);
    expect([...possibleAnswers(3, PRACTICE.given, PRACTICE.target)]).toEqual([PRACTICE.answer]);
    expect(makePuzzle(3, 5).given).toHaveLength(9);
  });
});

describe('numerical questions', () => {
  it('has 18 questions, using all tabs and a fair mix of answers', () => {
    expect(QUESTIONS).toHaveLength(18);
    expect(new Set(QUESTIONS.map((q) => q.tab)).size).toBe(TABS.length);
    const count = (a: string) => QUESTIONS.filter((q) => q.answer === a).length;
    expect([count('True'), count('False'), count('Cannot say')]).toEqual([7, 6, 5]);
  });

  it('market shares add up to 100', () => {
    Object.values(SHARES).forEach((s) => expect(Object.values(s).reduce((a, b) => a + b, 0)).toBe(100));
  });
});
