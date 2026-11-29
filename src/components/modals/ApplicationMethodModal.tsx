import React, { useEffect, useState } from 'react';
import { X, ExternalLink, Sparkles, Target } from 'lucide-react';
import { JobListing } from '../../types/jobs';

interface ApplicationMethodModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: JobListing;
  onManualApply: () => void;
  onAIOptimizedApply: () => void;
  onScoreCheck: () => void;
}

// Users called the old popup a fraud: the paid option was the default and the
// free one was red and labelled "Risky". Now: three plain buttons in one row,
// no scare words; prices are shown on the tool pages before any payment.
export const ApplicationMethodModal: React.FC<ApplicationMethodModalProps> = ({
  isOpen,
  onClose,
  job,
  onManualApply,
  onAIOptimizedApply,
  onScoreCheck,
}) => {
  // 'Apply now' first shows a one-step nudge; "Continue" is always one tap away.
  const [nudge, setNudge] = useState(false);
  useEffect(() => { if (isOpen) setNudge(false); }, [isOpen]);

  if (!isOpen) return null;

  const options = [
    { key: 'score', icon: Target, label: 'Check score', price: 'Does your resume match this JD?', onClick: onScoreCheck, primary: true },
    { key: 'optimize', icon: Sparkles, label: 'JD based resume', price: 'Optimize your resume for this JD', onClick: onAIOptimizedApply, primary: false },
    { key: 'direct', icon: ExternalLink, label: 'Apply now', price: 'Apply with your current resume', onClick: () => setNudge(true), primary: false },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="apply-modal-title"
        className="w-full max-w-lg rounded-2xl border border-slate-700/50 bg-slate-900 p-4 shadow-2xl sm:p-5"
      >
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h2 id="apply-modal-title" className="truncate text-base font-bold text-slate-100 sm:text-lg">
              {job.role_title}
            </h2>
            <p className="truncate text-xs text-slate-400 sm:text-sm">{job.company_name}</p>
          </div>
          <button
            onClick={onClose}
            className="-mr-1 -mt-1 flex h-9 w-9 flex-none items-center justify-center rounded-full text-slate-400 hover:bg-slate-700/50 hover:text-slate-200"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {nudge ? (
          <div className="mt-4">
            <p className="text-sm font-semibold text-slate-100">Is your resume ready for this job?</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Most companies use ATS software that filters resumes by the job's keywords before a recruiter sees them. Make sure yours gets through.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                onClick={onScoreCheck}
                className="flex min-h-11 flex-col items-center justify-center rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-2 py-2 text-white hover:from-emerald-600 hover:to-cyan-600"
              >
                <span className="text-xs font-semibold sm:text-sm">Check my resume</span>
                <span className="text-[10px] text-white/90 sm:text-xs">Match score in about 2 min</span>
              </button>
              <button
                onClick={onAIOptimizedApply}
                className="flex min-h-11 flex-col items-center justify-center rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 px-2 py-2 text-white hover:from-purple-700 hover:to-pink-700"
              >
                <span className="text-xs font-semibold sm:text-sm">JD based resume</span>
                <span className="text-[10px] text-white/90 sm:text-xs">Ready for this JD in 1 min</span>
              </button>
            </div>
            <button
              onClick={onManualApply}
              className="mt-2 flex min-h-11 w-full items-center justify-center rounded-xl border border-slate-600 px-2 text-xs font-semibold text-slate-200 hover:border-slate-400 sm:text-sm"
            >
              Continue to apply with current resume
            </button>
          </div>
        ) : (<>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {options.map(({ key, icon: Icon, label, price, onClick, primary }) => (
            <button
              key={key}
              onClick={onClick}
              className={`flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-center transition-colors ${
                primary
                  ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-white hover:from-emerald-600 hover:to-cyan-600'
                  : 'border border-slate-600 bg-slate-800/60 text-slate-100 hover:border-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs font-semibold leading-tight sm:text-sm">{label}</span>
              <span className={`text-[10px] leading-tight sm:text-xs ${primary ? 'text-white/90' : 'text-slate-400'}`}>{price}</span>
            </button>
          ))}
        </div>

        </>)}
      </div>
    </div>
  );
};
