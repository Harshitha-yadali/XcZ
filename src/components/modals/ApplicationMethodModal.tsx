import React from 'react';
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
// free one was red and labelled "Risky". Now: three buttons in one row, apply
// (free) first, every price shown before the click.
export const ApplicationMethodModal: React.FC<ApplicationMethodModalProps> = ({
  isOpen,
  onClose,
  job,
  onManualApply,
  onAIOptimizedApply,
  onScoreCheck,
}) => {
  if (!isOpen) return null;

  const options = [
    { key: 'direct', icon: ExternalLink, label: 'Apply now', price: 'Free', onClick: onManualApply, primary: true },
    { key: 'score', icon: Target, label: 'Check score', price: '1st free, then Rs.9', onClick: onScoreCheck, primary: false },
    { key: 'optimize', icon: Sparkles, label: 'Tailor resume', price: 'From Rs.19', onClick: onAIOptimizedApply, primary: false },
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

        <p className="mt-3 text-center text-[11px] leading-snug text-slate-400 sm:text-xs">
          Apply now opens the company website. Score check and tailoring are optional.
        </p>
      </div>
    </div>
  );
};
