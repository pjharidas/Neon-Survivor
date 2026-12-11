import React from 'react';
import type { RunSummary } from '../../core/types';
import { STORY_EPILOGUES } from '../../data/story';
import { formatDuration } from './MainMenu';

interface ResultsModalProps {
  summary: RunSummary;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

export const ResultsModal: React.FC<ResultsModalProps> = ({
  summary,
  onPlayAgain,
  onMainMenu
}) => {
  return (
    <div className="modal-backdrop" data-testid="results-modal">
      <div
        className={`modal-card chamfer ${summary.victory ? 'neon-panel' : 'neon-panel-magenta'}`}
      >
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <div
            data-testid="results-outcome"
            style={{
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: '0.14em',
              color: summary.victory ? 'var(--cyan)' : 'var(--red)'
            }}
          >
            {summary.victory ? 'VICTORY' : 'DEFEAT'}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            {summary.victory ? 'REACTOR WARDEN NEUTRALIZED' : 'SURVIVOR OFFLINE'}
          </div>
        </div>

        <div
          className="results-epilogue chamfer-sm"
          style={{
            borderColor: summary.victory
              ? 'rgba(0, 240, 255, 0.45)'
              : 'rgba(255, 43, 214, 0.45)'
          }}
        >
          <img
            src={
              summary.victory
                ? STORY_EPILOGUES.victory.portraitPath
                : STORY_EPILOGUES.defeat.portraitPath
            }
            alt="Kai Epilogue"
            className="results-epilogue-avatar"
          />
          <div className="results-epilogue-copy">
            <span className="results-epilogue-speaker">
              {summary.victory
                ? STORY_EPILOGUES.victory.speakerName
                : STORY_EPILOGUES.defeat.speakerName}
            </span>
            <span className="results-epilogue-quote">
              {summary.victory ? STORY_EPILOGUES.victory.quote : STORY_EPILOGUES.defeat.quote}
            </span>
          </div>
        </div>

        <div
          className="chamfer-sm"
          style={{
            padding: 12,
            background: 'rgba(14, 19, 31, 0.86)',
            border: '1px solid rgba(0,240,255,0.28)',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 10
          }}
        >
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>SCORE</div>
            <div data-testid="results-score" className="tabular" style={{ fontSize: 20, fontWeight: 800, color: 'var(--cyan)' }}>
              {summary.score.toLocaleString()}
            </div>
            {summary.isNewBestScore && (
              <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--xp-teal)' }}>
                NEW BEST
              </span>
            )}
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>DURATION</div>
            <div data-testid="results-duration" className="tabular" style={{ fontSize: 20, fontWeight: 800 }}>
              {formatDuration(summary.durationSeconds)}
            </div>
            {summary.isNewBestTime && (
              <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--xp-teal)' }}>
                NEW BEST
              </span>
            )}
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>ENEMIES DEFEATED</div>
            <div data-testid="results-kills" className="tabular" style={{ fontSize: 17, fontWeight: 800 }}>
              {summary.kills}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>FINAL LEVEL</div>
            <div className="tabular" style={{ fontSize: 17, fontWeight: 800 }}>
              LVL {summary.finalLevel}
            </div>
          </div>
          <div style={{ gridColumn: 'span 2' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>BOSS STATUS</div>
            <div
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: summary.bossDefeated ? 'var(--xp-teal)' : 'var(--orange)'
              }}
            >
              {summary.bossDefeated ? 'REACTOR WARDEN DEFEATED' : 'NOT DEFEATED'}
            </div>
          </div>
        </div>

        {summary.fragmentsEarned > 0 && (
          <div style={{ marginTop: 10 }}>
            <div style={{ fontSize: 10, color: 'var(--xp-teal)', fontWeight: 800, marginBottom: 4 }}>
              +{summary.fragmentsEarned} GRID FRAGMENTS EARNED
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {summary.fragmentBreakdown.map((item) => (
                <span
                  key={item.label}
                  className="chamfer-sm"
                  style={{
                    fontSize: 10,
                    padding: '3px 7px',
                    background: 'rgba(44, 242, 214, 0.14)',
                    border: '1px solid rgba(44, 242, 214, 0.4)',
                    color: '#D5FFF8'
                  }}
                >
                  {item.label} +{item.amount}
                </span>
              ))}
            </div>
          </div>
        )}

        {summary.selectedUpgrades.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
              BUILD SUMMARY
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {summary.selectedUpgrades.map((u) => (
                <span
                  key={u.id}
                  className="chamfer-sm"
                  style={{
                    fontSize: 11,
                    padding: '4px 8px',
                    background: 'rgba(0,240,255,0.12)',
                    border: '1px solid rgba(0,240,255,0.35)'
                  }}
                >
                  {u.name} ×{u.count}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="results-actions">
          <button
            type="button"
            data-testid="play-again-button"
            className="btn-cyber btn-cyber-primary chamfer-sm"
            onClick={onPlayAgain}
          >
            PLAY AGAIN
          </button>
          <button
            type="button"
            data-testid="results-menu-button"
            className="btn-cyber btn-cyber-ghost chamfer-sm"
            onClick={onMainMenu}
          >
            MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
};
