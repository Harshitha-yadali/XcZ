import React from 'react';
import { ResumeSheet } from './ResumeSheet';
import './fx3d.css';

export type UploadStagePhase = 'idle' | 'drag' | 'busy' | 'done' | 'error';

interface UploadStage3DProps {
  /**
   * idle:  the sheet floats above a glossy cloud and tilts with the pointer.
   * drag:  a file is over the box, the cloud wakes up and the sheet lifts.
   * busy:  the sheet slides into the cloud and the cloud fills with colour.
   *        The caller sets this from its real loading flag; there is no timer in here.
   * done:  the cloud turns green and a check draws itself.
   * error: the cloud spits the sheet back out (the box shows Try again).
   */
  phase: UploadStagePhase;
}

/**
 * The 3D picture inside the upload box. Decoration only: no handlers, no focus,
 * hidden from screen readers. The upload box around it keeps doing the work.
 * Tilt comes from --fx-rx / --fx-ry set by useTilt() on the upload box.
 */
const UploadStage3D: React.FC<UploadStage3DProps> = ({ phase }) => {
  // Unique per instance so two upload boxes on one page don't share a clipPath.
  const id = React.useId().replace(/:/g, '');
  return (
    <div className={`fx-scene fx-stage fx-stage--${phase}`} aria-hidden="true">
      <div className="fx-tilt fx-stage__tilt">
        <div className="fx-stage__sheet">
          <div className="fx-stage__float">
            <ResumeSheet />
          </div>
        </div>
      </div>
      <svg className="fx-cloud" viewBox="0 0 112 64">
        <defs>
          <clipPath id={`fxc-${id}`}>
            <rect x="10" y="38" width="92" height="24" rx="12" />
            <circle cx="32" cy="40" r="15" />
            <circle cx="56" cy="28" r="21" />
            <circle cx="80" cy="38" r="16" />
          </clipPath>
          <linearGradient id={`fxg-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop className="fx-cloud__stop-top" offset="0" />
            <stop className="fx-cloud__stop-bottom" offset="1" />
          </linearGradient>
        </defs>
        <g clipPath={`url(#fxc-${id})`}>
          <rect className="fx-cloud__body" width="112" height="64" fill={`url(#fxg-${id})`} />
          <rect className="fx-cloud__fill" width="112" height="64" />
          <ellipse className="fx-cloud__gloss" cx="48" cy="16" rx="14" ry="5" />
        </g>
        <path className="fx-cloud__check" d="M42 40 l9 9 l17 -18" pathLength={1} />
      </svg>
    </div>
  );
};

export default UploadStage3D;
