import React, { useEffect, useState } from 'react';
import { useTilt } from './useFx3D';
import './fx3d.css';

interface ScoreRing3DProps {
  /** The real score from the scoring API. This component never invents a number. */
  score: number;
  /** Tailwind stroke class for the score band, e.g. "stroke-emerald-400". */
  strokeClass: string;
  /** Tailwind text class for the score band. */
  textClass: string;
}

const CIRCUMFERENCE = 2 * Math.PI * 50;
const COUNT_MS = 1200;
/** Copies of the arc pushed back in Z give the ring its thickness. */
const DEPTH_LAYERS = [-12, -8, -4];

/**
 * 3D ring for the Score Checker result. The arc and the number count up together
 * from 0 to `score` and always end on exactly `score`. Screen readers get the
 * final score straight away from the label, not the moving digits.
 */
const ScoreRing3D: React.FC<ScoreRing3DProps> = ({ score, strokeClass, textClass }) => {
  const tiltRef = useTilt<HTMLDivElement>(true, 14);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / COUNT_MS);
      setProgress(1 - Math.pow(1 - t, 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score]);

  const done = progress >= 1;
  const shown = done ? score : Math.round(score * progress);
  const filled = Math.max(0, Math.min(100, score * progress));
  const dash = `${(filled / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`;

  const arc = (key: string, z: number, opacity: number) => (
    <svg
      key={key}
      className="fx-ring__layer"
      viewBox="0 0 120 120"
      style={{ transform: `translateZ(${z}px) rotate(-90deg)`, opacity }}
    >
      <circle cx="60" cy="60" r="50" fill="none" stroke="#1e293b" strokeWidth="10" />
      <circle
        cx="60" cy="60" r="50" fill="none" strokeWidth="10" strokeLinecap="round"
        className={strokeClass}
        strokeDasharray={dash}
      />
    </svg>
  );

  return (
    <div
      ref={tiltRef}
      className="fx-scene relative mx-auto h-40 w-40"
      role="img"
      aria-label={`Your ATS score is ${score} out of 100`}
    >
      <div className="fx-ring" aria-hidden="true">
        {DEPTH_LAYERS.map((z, index) => arc(`depth-${z}`, z, 0.18 + index * 0.1))}
        {arc('face', 0, 1)}
        <div className="fx-ring__value">
          <span className={`text-5xl font-bold tabular-nums ${textClass}`}>{shown}</span>
          <span className="text-sm text-slate-400">out of 100</span>
        </div>
      </div>
    </div>
  );
};

export default ScoreRing3D;
