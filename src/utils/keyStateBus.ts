/**
 * High-frequency zero-React-rerender bus for active key states,
 * reactive RGB timestamps, and knob rotation impulse.
 */

type KeyEventListener = (code: string, pressed: boolean) => void;

class KeyStateBus {
  pressed = new Set<string>();
  lastPressedTime = new Map<string, number>();
  knobRotation = 0;
  private listeners = new Set<KeyEventListener>();

  press(code: string) {
    if (!this.pressed.has(code)) {
      this.pressed.add(code);
      this.lastPressedTime.set(code, performance.now());
      this.listeners.forEach((fn) => fn(code, true));
    }
  }

  release(code: string) {
    if (this.pressed.has(code)) {
      this.pressed.delete(code);
      this.listeners.forEach((fn) => fn(code, false));
    }
  }

  pulseKnob(deltaRad: number) {
    this.knobRotation += deltaRad;
  }

  clearAll() {
    const active = Array.from(this.pressed);
    this.pressed.clear();
    active.forEach((c) => this.listeners.forEach((fn) => fn(c, false)));
  }

  subscribe(fn: KeyEventListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
}

export const keyStateBus = new KeyStateBus();
