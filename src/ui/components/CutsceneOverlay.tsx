import React, { useEffect, useState } from 'react';
import type { ActiveCutsceneView } from '../../core/types';

interface CutsceneOverlayProps {
  cutscene: ActiveCutsceneView;
  hasBossBar?: boolean;
  onAdvance: () => void;
  onDismiss: () => void;
}

export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({
  cutscene,
  hasBossBar = false,
  onAdvance,
  onDismiss
}) => {
  const [revealedChars, setRevealedChars] = useState(0);

  useEffect(() => {
    setRevealedChars(0);
    if (cutscene.mode !== 'cinematic') {
      setRevealedChars(cutscene.line.length);
      return;
    }
    const timer = window.setInterval(() => {
      setRevealedChars((prev) => {
        if (prev >= cutscene.line.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 2;
      });
    }, 24);
    return () => window.clearInterval(timer);
  }, [cutscene.id, cutscene.line, cutscene.mode]);

  if (cutscene.mode === 'cinematic') {
    const isTyping = revealedChars < cutscene.line.length;
    const shownText = isTyping ? cutscene.line.slice(0, revealedChars) : cutscene.line;

    const handleStageTap = (): void => {
      if (isTyping) {
        setRevealedChars(cutscene.line.length);
      } else {
        onAdvance();
      }
    };

    return (
      <div
        className="cinema-stage"
        data-testid="story-cutscene"
        onClick={handleStageTap}
      >
        <div className="cinema-letterbox-top">
          <span className="cinema-chapter-title">
            {cutscene.title || 'THE LAST SPARK'}
          </span>
          <button
            type="button"
            data-testid="cutscene-skip-button"
            className="cinema-skip-btn"
            onClick={(e) => {
              e.stopPropagation();
              onDismiss();
            }}
          >
            SKIP ALL ›
          </button>
        </div>

        <div className="cinema-bottom-dock">
          <div className={`cinema-dialogue-card chamfer ${cutscene.accent}`}>
            <div className="cinema-portrait-frame">
              <img
                src={cutscene.portraitPath}
                alt={cutscene.speakerName}
                className="cinema-portrait"
              />
            </div>

            <div className="cinema-text-col">
              <div className="cinema-speaker-row">
                <span className="cinema-speaker-name">{cutscene.speakerName}</span>
                <span className="cinema-speaker-role">{cutscene.speakerRole}</span>
                {cutscene.beatCount > 1 && (
                  <span className="cinema-beat-counter tabular">
                    {cutscene.beatIndex + 1}/{cutscene.beatCount}
                  </span>
                )}
              </div>

              <div className="cinema-line" data-testid="cutscene-line">
                {shownText}
                {isTyping && <span className="cinema-cursor">▌</span>}
              </div>

              <div className="cinema-footer-row">
                <div className="cinema-progress-track">
                  <div
                    className="cinema-progress-fill"
                    style={{ width: `${Math.round(cutscene.progress * 100)}%` }}
                  />
                </div>
                <span className="cinema-continue-hint">
                  {isTyping
                    ? 'TAP TEXT ›'
                    : cutscene.beatIndex + 1 < cutscene.beatCount
                      ? 'TAP TO CONTINUE ›'
                      : 'TAP TO START ›'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="cinema-letterbox-bottom" />
      </div>
    );
  }

  return (
    <div
      className={`cutscene-layer${hasBossBar ? ' under-boss' : ''}`}
      data-testid="story-cutscene"
    >
      <div className={`cutscene-bar chamfer-sm ${cutscene.accent}`}>
        <div className="cutscene-comms-card">
          <div className="cutscene-portrait-wrap">
            <img
              src={cutscene.portraitPath}
              alt={cutscene.speakerName}
              className="cutscene-portrait"
            />
          </div>
          <div className="cutscene-copy">
            <div className="cutscene-speaker-row">
              <span className="cutscene-speaker-name">{cutscene.speakerName}</span>
              <span className="cutscene-speaker-role">{cutscene.speakerRole}</span>
              <button
                type="button"
                data-testid="cutscene-skip-button"
                className="cutscene-skip-btn"
                onClick={onDismiss}
              >
                SKIP ›
              </button>
            </div>
            <div className="cutscene-line" data-testid="cutscene-line">
              {cutscene.line}
            </div>
            <div className="cutscene-progress-track">
              <div
                className="cutscene-progress-fill"
                style={{ width: `${Math.round(cutscene.progress * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
