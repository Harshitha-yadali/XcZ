import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import './fx3d.css';

interface FlipCard3DProps {
  /** The resume the user submitted. */
  original: React.ReactNode;
  /** The optimized resume. */
  optimized: React.ReactNode;
  /**
   * Identity of this result (the submitted resume object). The reveal flip plays
   * once per result; coming back from Edit shows the optimized side straight away.
   */
  revealKey: object;
}

/** Results whose reveal flip has already played. */
const revealed = new WeakSet<object>();

/** Hidden side: out of the tab order and out of the accessibility tree. */
const hiddenProps = { 'aria-hidden': true, inert: '' } as React.HTMLAttributes<HTMLDivElement>;

/**
 * Old resume on the front, optimized resume on the back. It starts on the old
 * one and turns over to the optimized one. A real button flips it back and
 * forth, so the comparison also works from the keyboard and a screen reader.
 */
const FlipCard3D: React.FC<FlipCard3DProps> = ({ original, optimized, revealKey }) => {
  const alreadyRevealed = revealed.has(revealKey);
  const [showOptimized, setShowOptimized] = useState(alreadyRevealed);
  const [instant, setInstant] = useState(alreadyRevealed);

  useEffect(() => {
    if (revealed.has(revealKey)) return;
    // Two frames so the browser paints the old resume before turning it over.
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        revealed.add(revealKey);
        setShowOptimized(true);
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [revealKey]);

  const flip = () => {
    setInstant(false);
    setShowOptimized((value) => !value);
  };

  return (
    <div className={`fx-flip ${showOptimized ? 'fx-flip--flipped' : ''} ${instant ? 'fx-flip--instant' : ''}`}>
      <div className="mb-3 flex items-center justify-center gap-3">
        <span className="text-sm font-medium text-slate-300" aria-live="polite">
          {showOptimized ? 'Optimized resume' : 'Your original resume'}
        </span>
        <button
          type="button"
          onClick={flip}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-brand-500/40 bg-brand-500/10 px-4 text-sm font-semibold text-brand-300 transition-colors hover:bg-brand-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {showOptimized ? 'Show original' : 'Show optimized'}
        </button>
      </div>
      <div className="fx-flip__inner">
        <div
          className={`fx-flip__face ${showOptimized ? 'fx-flip__face--hidden' : ''}`}
          {...(showOptimized ? hiddenProps : {})}
        >
          {original}
        </div>
        <div
          className={`fx-flip__face fx-flip__face--back ${showOptimized ? '' : 'fx-flip__face--hidden'}`}
          {...(showOptimized ? {} : hiddenProps)}
        >
          {optimized}
        </div>
      </div>
    </div>
  );
};

export default FlipCard3D;
