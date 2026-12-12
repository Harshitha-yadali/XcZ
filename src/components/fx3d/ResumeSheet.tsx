import React from 'react';

interface ResumeSheetProps {
  /** The optimized look: tidy lines and brand accents. */
  improved?: boolean;
  className?: string;
  children?: React.ReactNode;
}

const RAW_LINES = ['92%', '64%', '100%', '48%'];
const IMPROVED_LINES = ['100%', '94%', '88%'];

/**
 * A small paper resume drawn with divs. Sized in `em`, so the parent sets
 * width / height / font-size and the sheet scales with it. Purely decorative:
 * callers mark the surrounding scene aria-hidden.
 */
export const ResumeSheet: React.FC<ResumeSheetProps> = ({ improved = false, className = '', children }) => {
  const lines = improved ? IMPROVED_LINES : RAW_LINES;
  const section = (key: string) => (
    <div key={key} className="flex flex-col gap-[0.4em]">
      <div className={`h-[0.4em] w-[34%] rounded-full ${improved ? 'bg-brand-600' : 'bg-secondary-300'}`} />
      {lines.map((width, index) => (
        <div key={index} className="flex items-center gap-[0.4em]">
          {improved && <span className="h-[0.4em] w-[0.4em] shrink-0 rounded-full bg-brand-500" />}
          <span className="h-[0.32em] rounded-full bg-secondary-200" style={{ width }} />
        </div>
      ))}
    </div>
  );

  return (
    <div
      className={`relative h-full w-full overflow-hidden rounded-[0.5em] bg-white shadow-[0_1em_2.4em_rgba(0,0,0,0.45)] ${
        improved ? 'ring-2 ring-brand-500/80' : 'ring-1 ring-secondary-200'
      } ${className}`}
    >
      <div className="flex h-full flex-col gap-[0.8em] p-[1em]">
        <div className="flex flex-col gap-[0.4em]">
          <div className={`h-[0.7em] w-[58%] rounded-full ${improved ? 'bg-brand-700' : 'bg-secondary-600'}`} />
          <div className="h-[0.3em] w-[80%] rounded-full bg-secondary-200" />
        </div>
        {section('a')}
        {section('b')}
      </div>
      {children}
    </div>
  );
};
