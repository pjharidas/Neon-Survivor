export interface InputState {
  moveX: number;
  moveZ: number;
  dashPressed: boolean;
  jumpPressed: boolean;
}

export class InputManager {
  private readonly pressedKeys = new Set<string>();
  private joyX = 0;
  private joyZ = 0;
  private dashQueued = false;
  private jumpQueued = false;
  private pauseHandler: (() => void) | null = null;
  private upgradePickHandler: ((index: number) => void) | null = null;

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    this.pressedKeys.add(code);

    if (code === 'Space') {
      this.dashQueued = true;
    } else if (
      code === 'Tab' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight' ||
      code === 'KeyJ'
    ) {
      if (code === 'Tab') {
        e.preventDefault();
      }
      this.jumpQueued = true;
    } else if (code === 'Escape') {
      this.pauseHandler?.();
    } else if (code === 'Digit1') {
      this.upgradePickHandler?.(0);
    } else if (code === 'Digit2') {
      this.upgradePickHandler?.(1);
    } else if (code === 'Digit3') {
      this.upgradePickHandler?.(2);
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.pressedKeys.delete(e.code);
  };

  private readonly onBlur = (): void => {
    this.pressedKeys.clear();
    this.joyX = 0;
    this.joyZ = 0;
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
  }

  public setCallbacks(
    onPauseToggle: () => void,
    onUpgradePick: (index: number) => void
  ): void {
    this.pauseHandler = onPauseToggle;
    this.upgradePickHandler = onUpgradePick;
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
    this.dashQueued = false;
    this.jumpQueued = false;

    return { moveX, moveZ, dashPressed, jumpPressed };
  }
}
