/** Rules and solver for the Sliding Block game. No React in here. */

export type PieceKind = 'ball' | 'block' | 'fixed';

export interface Piece {
  id: string;
  kind: PieceKind;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Cell {
  x: number;
  y: number;
}

/**
 * A level drawn as text, one string per row:
 * `@` ball, `.` empty, lowercase letter = movable block, uppercase = fixed block.
 * The hole is kept apart because a block may start on top of it.
 */
export interface PuzzleDef {
  map: string[];
  hole: [number, number];
  /** Fewest drags that solve it, as found by `solve`. */
  min: number;
}

export interface Board {
  cols: number;
  rows: number;
  hole: Cell;
  pieces: Piece[];
}

export const parsePuzzle = (def: PuzzleDef): Board => {
  const boxes = new Map<string, Piece>();
  def.map.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const p = boxes.get(ch);
      if (!p) {
        const kind: PieceKind = ch === '@' ? 'ball' : ch === ch.toUpperCase() ? 'fixed' : 'block';
        boxes.set(ch, { id: ch, kind, x, y, w: 1, h: 1 });
      } else {
        p.w = Math.max(p.w, x - p.x + 1);
        p.h = y - p.y + 1;
      }
    }),
  );
  return {
    cols: def.map[0].length,
    rows: def.map.length,
    hole: { x: def.hole[0], y: def.hole[1] },
    pieces: [...boxes.values()],
  };
};

/** Can `piece` sit with its top-left corner on (x, y)? */
export const canPlace = (board: Board, pieces: Piece[], piece: Piece, x: number, y: number): boolean =>
  x >= 0 &&
  y >= 0 &&
  x + piece.w <= board.cols &&
  y + piece.h <= board.rows &&
  pieces.every(
    (o) => o.id === piece.id || x >= o.x + o.w || o.x >= x + piece.w || y >= o.y + o.h || o.y >= y + piece.h,
  );

export const isSolved = (board: Board, pieces: Piece[]): boolean =>
  pieces.some((p) => p.kind === 'ball' && p.x === board.hole.x && p.y === board.hole.y);

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** Every cell a piece can reach in one drag. */
export const reachable = (board: Board, pieces: Piece[], piece: Piece): Cell[] => {
  if (piece.kind === 'fixed') return [];
  const seen = new Set([piece.y * board.cols + piece.x]);
  const queue: Cell[] = [{ x: piece.x, y: piece.y }];
  for (let i = 0; i < queue.length; i++) {
    for (const [dx, dy] of DIRS) {
      const x = queue[i].x + dx;
      const y = queue[i].y + dy;
      if (seen.has(y * board.cols + x) || !canPlace(board, pieces, piece, x, y)) continue;
      seen.add(y * board.cols + x);
      queue.push({ x, y });
    }
  }
  return queue.slice(1);
};

/** Same-shaped blocks are interchangeable, which keeps the search small. */
const stateKey = (pieces: Piece[]): string =>
  pieces
    .filter((p) => p.kind !== 'fixed')
    .map((p) => `${p.kind === 'ball' ? '@' : `${p.w}${p.h}`}${p.x},${p.y}`)
    .sort()
    .join('|');

export type Move = { id: string; x: number; y: number };

/** Breadth-first search over drags. Returns the shortest solution, or null if none within `limit` positions. */
export const solve = (board: Board, limit = 200_000): Move[] | null => {
  interface Node {
    pieces: Piece[];
    parent: number;
    move: Move | null;
  }
  const nodes: Node[] = [{ pieces: board.pieces, parent: -1, move: null }];
  const seen = new Set([stateKey(board.pieces)]);
  for (let i = 0; i < nodes.length && nodes.length < limit; i++) {
    const { pieces } = nodes[i];
    for (const piece of pieces) {
      for (const { x, y } of reachable(board, pieces, piece)) {
        const next = pieces.map((p) => (p === piece ? { ...p, x, y } : p));
        const key = stateKey(next);
        if (seen.has(key)) continue;
        seen.add(key);
        const move = { id: piece.id, x, y };
        nodes.push({ pieces: next, parent: i, move });
        if (isSolved(board, next)) {
          const path: Move[] = [];
          for (let n = nodes.length - 1; nodes[n].move; n = nodes[n].parent) path.unshift(nodes[n].move as Move);
          return path;
        }
      }
    }
  }
  return null;
};
