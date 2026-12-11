import React from 'react';
import type { ActiveCutsceneView } from '../../core/types';

interface CutsceneOverlayProps {
  cutscene: ActiveCutsceneView;
  hasBossBar: boolean;
  onDismiss: () => void;
}

export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({
  cutscene,
  hasBossBar,
  onDismiss
}) => {
  const isSlowMo = cutscene.slowMoScale < 0.8;

  return (
    <div className="cutscene-layer" data-testid="story-cutscene">
      {isSlowMo && (
        <>
          <div className="cutscene-bar cutscene-bar-top" />
          <div className="cutscene-bar cutscene-bar-bottom" />
        </>
      )}

      <button
        type="button"
        className={`cutscene-comms-card chamfer-sm accent-${cutscene.accent}`}
        style={{
          top: hasBossBar ? 'calc(104px + var(--safe-top))' : 'calc(54px + var(--safe-top))'
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
        }}
        onClick={onDismiss}
        aria-label="Skip story transmission"
      >
        <div className="cutscene-portrait-wrap chamfer-sm">
          <img
            src={cutscene.portraitPath}
            alt={cutscene.speakerName}
            className="cutscene-portrait-img"
          />
        </div>

        <div className="cutscene-body">
          <div className="cutscene-head">
            <span className="cutscene-speaker">{cutscene.speakerName}</span>
            <span className="cutscene-role">{cutscene.speakerRole}</span>
            <span className="cutscene-skip">SKIP ›</span>
          </div>
          <div className="cutscene-line">{cutscene.line}</div>
        </div>

        <div className="cutscene-progress-track">
          <div
            className="cutscene-progress-fill"
            style={{ width: `${Math.round(cutscene.progress * 100)}%` }}
          />
        </div>
      </button>
    </div>
  );
};
