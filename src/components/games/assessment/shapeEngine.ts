/** Puzzle maker for the Shape Deduction game. No React in here. */

/** Index into SHAPE_NAMES. */
export type Shape = number;
export type Cells = (Shape | null)[];

export const SHAPE_NAMES = ['plus', 'circle', 'triangle', 'square'] as const;

export interface ShapePuzzle {
  /** Grid is n × n and uses the first n shapes. */
  n: number;
  /** Row by row. null = blank. The target cell is always null. */
  given: Cells;
  target: number;
  answer: Shape;
}

const cache = new Map<number, Shape[][]>();

/** Every n × n grid where each row and column holds each shape once (12 for n=3, 576 for n=4). */
export const latinSquares = (n: number): Shape[][] => {
  const hit = cache.get(n);
  if (hit) return hit;
  const out: Shape[][] = [];
  const grid: Shape[] = [];
  const fill = (i: number) => {
    if (i === n * n) {
      out.push([...grid]);
      return;
    }
    for (let s = 0; s < n; s++) {
      let ok = true;
      for (let c = Math.floor(i / n) * n; c < i; c++) if (grid[c] === s) ok = false;
      for (let c = i - n; c >= 0; c -= n) if (grid[c] === s) ok = false;
      if (!ok) continue;
      grid[i] = s;
      fill(i + 1);
      grid.length = i;
    }
  };
  fill(0);
  cache.set(n, out);
  return out;
};

/** Every shape the target could still be. A fair puzzle has exactly one. */
export const possibleAnswers = (n: number, given: Cells, target: number): Set<Shape> =>
  new Set(
    latinSquares(n)
      .filter((sq) => given.every((g, i) => g === null || sq[i] === g))
      .map((sq) => sq[target]),
  );

/** True when the target's own row and column already show every other shape. */
export const isDirect = ({ n, given, target }: ShapePuzzle): boolean => {
  const row = Math.floor(target / n);
  const col = target % n;
  const seen = new Set<Shape>();
  given.forEach((g, i) => {
    if (g !== null && (Math.floor(i / n) === row || i % n === col)) seen.add(g);
  });
  return seen.size === n - 1;
};

const shuffle = <T>(items: T[], rnd: () => number): T[] => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Build a puzzle with `givens` shapes showing and one certain answer. */
export const makePuzzle = (n: number, givens: number, indirect = false, rnd: () => number = Math.random): ShapePuzzle => {
  const squares = latinSquares(n);
  let best: ShapePuzzle | null = null;
  let bestCount = Infinity;
  for (let attempt = 0; attempt < 300; attempt++) {
    const sq = squares[Math.floor(rnd() * squares.length)];
    const target = Math.floor(rnd() * n * n);
    const given: Cells = sq.map((s, i) => (i === target ? null : s));
    let count = n * n - 1;
    for (const i of shuffle(sq.map((_, k) => k), rnd)) {
      if (count === givens) break;
      if (given[i] === null) continue;
      const kept = given[i];
      given[i] = null;
      if (possibleAnswers(n, given, target).size === 1) count--;
      else given[i] = kept;
    }
    const puzzle = { n, given, target, answer: sq[target] };
    if (count === givens && (!indirect || !isDirect(puzzle))) return puzzle;
    if (count < bestCount) {
      best = puzzle;
      bestCount = count;
    }
  }
  return best as ShapePuzzle;
};

/** [grid size, shapes shown, needs a deduction step] for each question, easy to hard. */
export const SESSION_PLAN: [number, number, boolean][] = [
  [3, 6, false],
  [3, 6, false],
  [3, 5, false],
  [3, 5, false],
  [3, 4, true],
  [3, 4, true],
  [3, 3, true],
  [3, 2, true],
  [4, 9, false],
  [4, 8, false],
  [4, 8, true],
  [4, 7, true],
  [4, 7, true],
  [4, 6, true],
  [4, 6, true],
];

export const makeSession = (): ShapePuzzle[] => SESSION_PLAN.map(([n, g, hard]) => makePuzzle(n, g, hard));

/** The first tutorial step: one shape missing from a full grid. */
export const EASY: ShapePuzzle = {
  n: 3,
  given: [0, 1, null, 1, 2, 0, 2, 0, 1],
  target: 2,
  answer: 2,
};

/** The second tutorial step, and the animated demo. */
export const PRACTICE: ShapePuzzle = {
  n: 3,
  given: [0, null, 1, null, 0, null, null, null, null],
  target: 8,
  answer: 0,
};
