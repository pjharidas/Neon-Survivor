import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { HudSnapshot } from '../core/types';
import { GameController } from '../engine/gameController';
import { ArmoryModal } from '../ui/components/ArmoryModal';
import { CutsceneOverlay } from '../ui/components/CutsceneOverlay';
import { Hud } from '../ui/components/Hud';
import { HowToPlayModal } from '../ui/components/HowToPlayModal';
import { LevelUpModal } from '../ui/components/LevelUpModal';
import { MainMenu } from '../ui/components/MainMenu';
import { PauseModal } from '../ui/components/PauseModal';
import { ResultsModal } from '../ui/components/ResultsModal';
import { SettingsModal } from '../ui/components/SettingsModal';
import { WebGLFallback } from '../ui/components/WebGLFallback';

export const App: React.FC = () => {
  const controller = useMemo(() => new GameController(), []);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [snapshot, setSnapshot] = useState<HudSnapshot>(() => controller.getSnapshot());
  const [webglReady, setWebglReady] = useState(true);
  const [showArmory, setShowArmory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  useEffect(() => {
    const unsub = controller.subscribe(setSnapshot);
    const host = canvasHostRef.current;
    if (host) {
      const ok = controller.mount(host, overlayCanvasRef.current);
      setWebglReady(ok);
    }
    return () => {
      unsub();
      controller.unmount();
    };
  }, [controller]);

  if (!webglReady) {
    return <WebGLFallback />;
  }

  return (
    <div
      className="app-shell"
      onPointerDown={() => controller.unlockAudioFromGesture()}
    >
      <div ref={canvasHostRef} className="game-canvas-host" />
      <canvas ref={overlayCanvasRef} className="combat-overlay-canvas" />

      {snapshot.state === 'MAIN_MENU' && (
        <MainMenu
          snapshot={snapshot}
          onPlay={() => controller.startRun()}
          onSelectArena={(id) => controller.selectArena(id)}
          onOpenArmory={() => setShowArmory(true)}
          onOpenHowToPlay={() => setShowHowToPlay(true)}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {(snapshot.state === 'PLAYING' ||
        snapshot.state === 'PAUSED' ||
        snapshot.state === 'LEVEL_UP') &&
        snapshot.activeCutscene?.mode !== 'cinematic' && (
        <Hud
          snapshot={snapshot}
          onPause={() => controller.pause()}
          onJoystickMove={(x, z) => controller.setJoystickVector(x, z)}
          onDash={() => controller.triggerDash()}
          onJump={() => controller.triggerJump()}
          onBirdEye={() => controller.triggerBirdEye()}
          onEarthquake={() => controller.triggerEarthquake()}
          onLookDrag={(dx, dy) => controller.addLookDelta(dx, dy, true)}
          onTouchFire={(held) => controller.setFireHeld(held)}
          onToggleAim={() => controller.toggleAim()}
          onSelectGun={(gun) => controller.selectGun(gun)}
        />
      )}

      {snapshot.state === 'PLAYING' && snapshot.activeCutscene && (
        <CutsceneOverlay
          cutscene={snapshot.activeCutscene}
          hasBossBar={Boolean(snapshot.boss && snapshot.boss.active)}
          onAdvance={() => controller.advanceCutscene()}
          onDismiss={() => controller.dismissCutscene()}
        />
      )}

      {(snapshot.state === 'PLAYING' || snapshot.state === 'LEVEL_UP') &&
        snapshot.pendingChoices.length > 0 && (
          <LevelUpModal
            level={snapshot.level}
            pendingCount={snapshot.pendingLevelUps}
            timeRemaining={snapshot.upgradeTimeRemaining}
            duration={snapshot.upgradeDuration}
            holdSlot={snapshot.upgradeHoldSlot}
            holdRatio={snapshot.upgradeHoldRatio}
            isPausedMode={snapshot.state === 'LEVEL_UP'}
            choices={snapshot.pendingChoices}
            onChoose={(idx) => controller.chooseUpgrade(idx)}
          />
        )}

      {snapshot.state === 'PAUSED' && !showSettings && (
        <PauseModal
          onResume={() => controller.resume()}
          onRestart={() => controller.startRun()}
          onOpenSettings={() => setShowSettings(true)}
          onMainMenu={() => controller.returnToMainMenu()}
        />
      )}

      {snapshot.state === 'RESULTS' && snapshot.runSummary && (
        <ResultsModal
          summary={snapshot.runSummary}
          onPlayAgain={() => controller.startRun()}
          onNextArena={
            snapshot.runSummary.victory && snapshot.runSummary.nextArenaId
              ? () => controller.startNextArena()
              : undefined
          }
          onMainMenu={() => controller.returnToMainMenu()}
        />
      )}

      {showHowToPlay && <HowToPlayModal onClose={() => setShowHowToPlay(false)} />}

      {showArmory && (
        <ArmoryModal
          snapshot={snapshot}
          onSelectCosmetic={(id) => controller.purchaseOrSelectCosmetic(id)}
          onUpgradePerk={(key) => controller.upgradePerk(key)}
          onSelectChallenge={(mode) => controller.setChallengeMode(mode)}
          onClose={() => setShowArmory(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={snapshot.settings}
          onUpdate={(partial) => controller.updateSettings(partial)}
          onResetData={() => controller.resetSavedData()}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
};
