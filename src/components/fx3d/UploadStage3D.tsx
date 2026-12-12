import React from 'react';
import { ResumeSheet } from './ResumeSheet';
import './fx3d.css';

export type UploadStagePhase = 'idle' | 'drag' | 'busy';

interface UploadStage3DProps {
  /**
   * idle: the sheet floats above the box and tilts with the pointer.
   * drag: a file is over the box, the sheet lifts and glows.
   * busy: the sheet flies into the box and a scan line sweeps. The caller sets
   *       this from its real loading flag; there is no timer in here.
   */
  phase: UploadStagePhase;
}

/**
 * The 3D picture inside the upload box. Decoration only: no handlers, no focus,
 * hidden from screen readers. The upload box around it keeps doing the work.
 * Tilt comes from --fx-rx / --fx-ry set by useTilt() on the upload box.
 */
const UploadStage3D: React.FC<UploadStage3DProps> = ({ phase }) => (
  <div className={`fx-scene fx-stage fx-stage--${phase}`} aria-hidden="true">
    <div className="fx-stage__box-back" />
    <div className="fx-tilt fx-stage__tilt">
      <div className="fx-stage__sheet">
        <div className="fx-stage__float">
          <ResumeSheet />
          <span className="fx-scan" />
        </div>
      </div>
    </div>
    <div className="fx-stage__box-front" />
  </div>
);

export default UploadStage3D;
