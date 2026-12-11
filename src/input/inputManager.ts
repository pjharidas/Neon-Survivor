import type { AimPlatformMode } from '../core/types';

export interface InputState {
  moveX: number;
  moveZ: number;
  dashPressed: boolean;
  jumpPressed: boolean;
  lookDeltaX: number;
  lookDeltaY: number;
  fireHeld: boolean;
  aimHeld: boolean;
  aimMode: AimPlatformMode;
  earthquakePressed: boolean;
  birdEyePressed: boolean;
  cycleGunDelta: number;
  selectGunIndex: number | null;
}

export interface UpgradeHoldState {
  slot: number | null;
  ratio: number;
  completedIndex: number | null;
}

export class InputManager {
  private readonly pressedKeys = new Set<string>();
  private joyX = 0;
  private joyZ = 0;
  private dashQueued = false;
  private jumpQueued = false;
  private earthquakeQueued = false;
  private birdEyeQueued = false;
  private lookDeltaAccumX = 0;
  private lookDeltaAccumY = 0;
  private fireActive = false;
  private aimActive = false;
  private aimToggled = false;
  private aimModeState: AimPlatformMode = 'web';
  private cycleGunAccum = 0;
  private selectGunIdx: number | null = null;
  private pauseHandler: (() => void) | null = null;
  private upgradePickHandler: ((index: number) => void) | null = null;
  private heldUpgradeSlot: number | null = null;
  private heldUpgradeElapsed = 0;
  private upgradeHoldConsumed = false;

  private mapUpgradeSlot(code: string): number | null {
    if (code === 'Digit1' || code === 'Numpad1') return 0;
    if (code === 'Digit2' || code === 'Numpad2') return 1;
    if (code === 'Digit3' || code === 'Numpad3') return 2;
    return null;
  }

  public pressKey(code: string): boolean {
    this.pressedKeys.add(code);

    if (code === 'Space') {
      this.dashQueued = true;
      return false;
    }
    if (code === 'Tab' || code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyJ') {
      this.jumpQueued = true;
      return code === 'Tab';
    }
    if (code === 'Escape') {
      this.pauseHandler?.();
      return false;
    }
    if (code === 'KeyE') {
      this.earthquakeQueued = true;
      return false;
    }
    if (code === 'KeyV') {
      this.birdEyeQueued = true;
      return false;
    }
    if (code === 'KeyQ' || code === 'KeyR') {
      this.cycleGunAccum += 1;
      return false;
    }

    const slot = this.mapUpgradeSlot(code);
    if (slot !== null && slot !== this.heldUpgradeSlot) {
      this.heldUpgradeSlot = slot;
      this.heldUpgradeElapsed = 0;
      this.upgradeHoldConsumed = false;
    }
    return false;
  }

  public releaseKey(code: string): void {
    this.pressedKeys.delete(code);
    const slot = this.mapUpgradeSlot(code);
    if (slot !== null && slot === this.heldUpgradeSlot) {
      this.heldUpgradeSlot = null;
      this.heldUpgradeElapsed = 0;
      this.upgradeHoldConsumed = false;
    }
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (this.pressKey(e.code)) {
      e.preventDefault();
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.releaseKey(e.code);
  };

  private readonly onBlur = (): void => {
    this.pressedKeys.clear();
    this.joyX = 0;
    this.joyZ = 0;
    this.lookDeltaAccumX = 0;
    this.lookDeltaAccumY = 0;
    this.fireActive = false;
    this.aimActive = false;
    this.aimToggled = false;
    this.cycleGunAccum = 0;
    this.selectGunIdx = null;
    this.heldUpgradeSlot = null;
    this.heldUpgradeElapsed = 0;
    this.upgradeHoldConsumed = false;
  };

  public attach(): void {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  public detach(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.pressedKeys.clear();
    this.joyX = 0;
    this.joyZ = 0;
    this.dashQueued = false;
    this.jumpQueued = false;
    this.earthquakeQueued = false;
    this.birdEyeQueued = false;
    this.lookDeltaAccumX = 0;
    this.lookDeltaAccumY = 0;
    this.fireActive = false;
    this.aimActive = false;
    this.aimToggled = false;
    this.cycleGunAccum = 0;
    this.selectGunIdx = null;
    this.heldUpgradeSlot = null;
    this.heldUpgradeElapsed = 0;
    this.upgradeHoldConsumed = false;
  }

  public setCallbacks(
    onPauseToggle: () => void,
    onUpgradePick?: (index: number) => void
  ): void {
    this.pauseHandler = onPauseToggle;
    this.upgradePickHandler = onUpgradePick ?? null;
  }

  public updateUpgradeHold(
    dt: number,
    hasPendingChoices: boolean,
    holdDuration: number
  ): UpgradeHoldState {
    if (!hasPendingChoices || this.heldUpgradeSlot === null || this.upgradeHoldConsumed) {
      if (!hasPendingChoices) {
        this.heldUpgradeElapsed = 0;
        this.upgradeHoldConsumed = false;
      }
      return { slot: null, ratio: 0, completedIndex: null };
    }

    this.heldUpgradeElapsed += Math.max(0, dt);
    if (this.heldUpgradeElapsed >= holdDuration) {
      const picked = this.heldUpgradeSlot;
      this.upgradeHoldConsumed = true;
      this.heldUpgradeElapsed = 0;
      this.upgradePickHandler?.(picked);
      return { slot: picked, ratio: 1, completedIndex: picked };
    }

    return {
      slot: this.heldUpgradeSlot,
      ratio: Math.min(1, this.heldUpgradeElapsed / holdDuration),
      completedIndex: null
    };
  }

  public setJoystickVector(x: number, z: number): void {
    const len = Math.hypot(x, z);
    if (len > 1) {
      this.joyX = x / len;
      this.joyZ = z / len;
    } else {
      this.joyX = x;
      this.joyZ = z;
    }
  }

  public triggerDash(): void {
    this.dashQueued = true;
  }

  public triggerJump(): void {
    this.jumpQueued = true;
  }

  public triggerEarthquake(): void {
    this.earthquakeQueued = true;
  }

  public triggerBirdEye(): void {
    this.birdEyeQueued = true;
  }

  public addLookDelta(dx: number, dy = 0): void {
    this.lookDeltaAccumX += dx;
    this.lookDeltaAccumY += dy;
  }

  public cycleGun(delta: number): void {
    this.cycleGunAccum += delta >= 0 ? 1 : -1;
  }

  public selectGunIndex(index: number): void {
    this.selectGunIdx = index;
  }

  public setFireHeld(active: boolean): void {
    this.fireActive = active;
  }

  public setAimHeld(active: boolean): void {
    this.aimActive = active;
    if (active) {
      this.aimToggled = false;
    }
  }

  public toggleAim(): void {
    this.aimToggled = !this.aimToggled;
  }

  public setAimMode(mode: AimPlatformMode): void {
    this.aimModeState = mode;
  }

  public consumeInput(): InputState {
    let kx = 0;
    let kz = 0;
    if (this.pressedKeys.has('KeyA') || this.pressedKeys.has('ArrowLeft')) kx -= 1;
    if (this.pressedKeys.has('KeyD') || this.pressedKeys.has('ArrowRight')) kx += 1;
    if (this.pressedKeys.has('KeyW') || this.pressedKeys.has('ArrowUp')) kz -= 1;
    if (this.pressedKeys.has('KeyS') || this.pressedKeys.has('ArrowDown')) kz += 1;

    const kLen = Math.hypot(kx, kz);
    if (kLen > 0) {
      kx /= kLen;
      kz /= kLen;
    }

    const useJoystick = Math.hypot(this.joyX, this.joyZ) > 0.05;
    const moveX = useJoystick ? this.joyX : kx;
    const moveZ = useJoystick ? this.joyZ : kz;
    const dashPressed = this.dashQueued;
    const jumpPressed = this.jumpQueued;
    const earthquakePressed = this.earthquakeQueued;
    const birdEyePressed = this.birdEyeQueued;
    const lookDeltaX = this.lookDeltaAccumX;
    const lookDeltaY = this.lookDeltaAccumY;
    const fireHeld = this.fireActive || this.pressedKeys.has('KeyF');
    const aimHeld = this.aimActive || this.aimToggled || this.pressedKeys.has('KeyC');
    const aimMode = this.aimModeState;
    const cycleGunDelta = this.cycleGunAccum;
    const selectGunIndex = this.selectGunIdx;
    this.dashQueued = false;
    this.jumpQueued = false;
    this.earthquakeQueued = false;
    this.birdEyeQueued = false;
    this.lookDeltaAccumX = 0;
    this.lookDeltaAccumY = 0;
    this.cycleGunAccum = 0;
    this.selectGunIdx = null;

    return {
      moveX,
      moveZ,
      dashPressed,
      jumpPressed,
      lookDeltaX,
      lookDeltaY,
      fireHeld,
      aimHeld,
      aimMode,
      earthquakePressed,
      birdEyePressed,
      cycleGunDelta,
      selectGunIndex
    };
  }
}
