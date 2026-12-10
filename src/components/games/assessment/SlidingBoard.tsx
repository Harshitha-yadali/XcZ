import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { canPlace, type Board, type Cell, type Move, type Piece } from './slidingEngine';

const COLOURS = ['#0ea5a4', '#f59e0b', '#8b5cf6', '#22a55b', '#ec4899', '#3b82f6', '#f97316', '#6366f1', '#84a616', '#14b8d4', '#c084fc'];

const colourOf = (pieces: Piece[], piece: Piece) =>
  COLOURS[pieces.filter((p) => p.kind === 'block').findIndex((p) => p.id === piece.id) % COLOURS.length];

const Screws = () => (
  <>
    {['left-1 top-1', 'right-1 top-1', 'bottom-1 left-1', 'bottom-1 right-1'].map((pos) => (
      <svg key={pos} viewBox="0 0 10 10" className={`absolute aspect-square w-[min(0.8rem,26%)] ${pos}`} aria-hidden="true">
        <circle cx="5" cy="5" r="4.5" fill="#cbd5e1" stroke="#475569" />
        <path d="M2.5 7.5 7.5 2.5" stroke="#475569" strokeWidth="1.4" />
      </svg>
    ))}
  </>
);

interface Drag {
  id: string;
  /** The finger doing the dragging. Any other finger is ignored. */
  pointerId: number;
  startX: number;
  startY: number;
  cell: number;
  from: Cell;
  at: Cell;
}

interface Props {
  board: Board;
  pieces: Piece[];
  /** Left out for the demo board, which cannot be touched. */
  onMove?: (id: string, x: number, y: number) => void;
  /** Pulses this piece and the place it should go. */
  hint?: Move | null;
  /** The ball is dropping into the hole. */
  sinking?: boolean;
}

export function SlidingBoard({ board, pieces, onMove, hint, sinking }: Props) {
  const boardRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [ghost, setGhost] = useState<(Cell & { id: string }) | null>(null);
  const live = Boolean(onMove) && !sinking;

  const down = (e: PointerEvent, piece: Piece) => {
    if (!live || drag.current || e.button !== 0 || !boardRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const from = { x: piece.x, y: piece.y };
    drag.current = {
      id: piece.id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      cell: boardRef.current.getBoundingClientRect().width / board.cols,
      from,
      at: from,
    };
    setGhost({ id: piece.id, ...from });
  };

  const end = (commit: boolean, pointerId: number) => {
    const d = drag.current;
    if (!d || d.pointerId !== pointerId) return;
    drag.current = null;
    setGhost(null);
    if (commit && (d.at.x !== d.from.x || d.at.y !== d.from.y)) onMove?.(d.id, d.at.x, d.at.y);
  };

  const move = (e: PointerEvent, piece: Piece) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const wantX = d.from.x + (e.clientX - d.startX) / d.cell;
    const wantY = d.from.y + (e.clientY - d.startY) / d.cell;
    const free = (x: number, y: number) => canPlace(board, pieces, piece, x, y);

    // Walk one free cell at a time towards the pointer, so nothing can jump over another piece.
    for (;;) {
      const dx = Math.sign(Math.round(wantX) - d.at.x);
      const dy = Math.sign(Math.round(wantY) - d.at.y);
      const goX = dx !== 0 && free(d.at.x + dx, d.at.y);
      const goY = dy !== 0 && free(d.at.x, d.at.y + dy);
      if (!goX && !goY) break;
      const sideways = goX && (!goY || Math.abs(wantX - d.at.x) >= Math.abs(wantY - d.at.y));
      d.at = sideways ? { x: d.at.x + dx, y: d.at.y } : { x: d.at.x, y: d.at.y + dy };
      if (piece.kind === 'ball' && d.at.x === board.hole.x && d.at.y === board.hole.y) return end(true, e.pointerId);
    }

    // Between cells, follow the pointer smoothly along one axis.
    const offset = (v: number) => Math.max(-0.5, Math.min(0.5, v));
    const ox = offset(wantX - d.at.x);
    const oy = offset(wantY - d.at.y);
    const canX = free(d.at.x + Math.sign(ox), d.at.y);
    const canY = free(d.at.x, d.at.y + Math.sign(oy));
    const alongX = canX && (!canY || Math.abs(ox) >= Math.abs(oy));
    setGhost({ id: d.id, x: d.at.x + (alongX ? ox : 0), y: d.at.y + (!alongX && canY ? oy : 0) });
  };

  const key = (e: KeyboardEvent, piece: Piece) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!live || !step) return;
    e.preventDefault();
    const [x, y] = [piece.x + step[0], piece.y + step[1]];
    if (canPlace(board, pieces, piece, x, y)) onMove?.(piece.id, x, y);
  };

  const box = (x: number, y: number, w: number, h: number) => ({
    left: `${(x / board.cols) * 100}%`,
    top: `${(y / board.rows) * 100}%`,
    width: `${(w / board.cols) * 100}%`,
    height: `${(h / board.rows) * 100}%`,
  });

  const hinted = hint && pieces.find((p) => p.id === hint.id);

  return (
    <div className="rounded-2xl bg-slate-300 p-1.5 shadow-inner">
      <div ref={boardRef} className="relative w-full select-none" style={{ aspectRatio: `${board.cols} / ${board.rows}`, touchAction: 'none' }}>
        {Array.from({ length: board.cols * board.rows }, (_, i) => (
          <div key={i} className="absolute p-[3px]" style={box(i % board.cols, Math.floor(i / board.cols), 1, 1)}>
            <div className="h-full w-full rounded-lg bg-slate-200" />
          </div>
        ))}
        <div className="absolute" style={box(board.hole.x, board.hole.y, 1, 1)} role="img" aria-label="Black hole">
          <div className="absolute inset-[12%] rounded-full bg-black shadow-[0_0_0_3px_#94a3b8]" />
        </div>
        {hint && hinted && (
          <div data-hint className="pointer-events-none absolute z-[15] animate-pulse rounded-xl border-4 border-dashed border-blue-700" style={box(hint.x, hint.y, hinted.w, hinted.h)} />
        )}
        {pieces.map((p) => {
          const held = ghost?.id === p.id;
          const pos = held ? ghost : p;
          const label = p.kind === 'ball' ? 'Red ball' : p.kind === 'fixed' ? 'Fixed block' : `Block ${p.w} by ${p.h}`;
          const inside =
            p.kind === 'ball' ? (
              <span
                className={`absolute inset-[14%] rounded-full transition-all duration-500 ease-in ${sinking ? 'scale-0 opacity-40' : ''}`}
                style={{ background: 'radial-gradient(circle at 35% 30%, #ff8a80, #e11d1d 55%, #991b1b)', boxShadow: sinking ? 'none' : '0 3px 6px rgba(0,0,0,.35)' }}
              />
            ) : p.kind === 'fixed' ? (
              <span className="absolute inset-[3px] rounded-lg bg-slate-500 shadow-inner">
                <Screws />
              </span>
            ) : (
              <span
                className="absolute inset-[3px] rounded-xl"
                style={{
                  background: colourOf(pieces, p),
                  boxShadow: `inset 0 2px 0 rgba(255,255,255,.35), inset 0 -3px 0 rgba(0,0,0,.18)${held ? ', 0 6px 14px rgba(15,23,42,.35)' : ''}`,
                }}
              />
            );
          const ms = onMove ? 120 : 600;
          const style = {
            ...box(pos.x, pos.y, p.w, p.h),
            minWidth: 0,
            minHeight: 0,
            zIndex: held ? 20 : p.kind === 'ball' ? 10 : 1,
            touchAction: 'none',
            transition: held ? 'none' : `left ${ms}ms ease, top ${ms}ms ease`,
          };
          if (!onMove || p.kind === 'fixed') {
            return (
              <div key={p.id} role="img" aria-label={label} className="absolute" style={style}>
                {inside}
              </div>
            );
          }
          return (
            <button
              key={p.id}
              type="button"
              aria-label={`${label}, column ${p.x + 1}, row ${p.y + 1}. Use arrow keys to move.`}
              data-piece={p.id}
              className={`absolute rounded-xl ${hint?.id === p.id && !held ? 'animate-pulse ring-4 ring-blue-700' : ''} ${held ? 'cursor-grabbing' : 'cursor-grab'}`}
              style={style}
              onPointerDown={(e) => down(e, p)}
              onPointerMove={(e) => move(e, p)}
              onPointerUp={(e) => end(true, e.pointerId)}
              onPointerCancel={(e) => end(false, e.pointerId)}
              onKeyDown={(e) => key(e, p)}
            >
              {inside}
            </button>
          );
        })}
      </div>
    </div>
  );
}
