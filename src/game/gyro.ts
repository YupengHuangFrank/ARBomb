// SPEC sections 11.4 and 17: bubble physics and hold logic. Pure; the caller supplies time and tilt.
import { IN_RING } from './modules/others';
import type { GyroStep, RingColor } from './types';

export type Vec2 = [number, number];
export const TILT_SMOOTH = 0.25;
export const TILT_DEADZONE = 0.03;
export const SPRING = 12;
export const DAMP = 3;
export const MAX_DT = 0.05;
export const OFF_DISH_GRACE = 1.0;

export interface BubbleState { p: Vec2; v: Vec2 }

/** One physics step: acc = -12 * tilt - 3 * v (dt clamped to 0.05 s). */
export function stepBubble(s: BubbleState, tilt: Vec2, dtSec: number): BubbleState {
  const dt = Math.min(Math.max(dtSec, 0), MAX_DT);
  const ax = -SPRING * tilt[0] - DAMP * s.v[0];
  const ay = -SPRING * tilt[1] - DAMP * s.v[1];
  const v: Vec2 = [s.v[0] + ax * dt, s.v[1] + ay * dt];
  return { v, p: [s.p[0] + v[0] * dt, s.p[1] + v[1] * dt] };
}

export const len = (v: Vec2) => Math.hypot(v[0], v[1]);

export interface GyroEvents { offDish: boolean; stepDone: boolean }

/** Runtime state of a started gyro module. */
export class GyroSim {
  bubble: BubbleState = { p: [0, 0], v: [0, 0] };
  tf: Vec2 = [0, 0];
  holdSec = 0;
  grace = 0;
  constructor(public centres: Record<RingColor, Vec2>) {}

  resetBubble() { this.bubble = { p: [0, 0], v: [0, 0] }; this.holdSec = 0; }

  /** Filtered tilt with deadzone. */
  filterTilt(raw: Vec2): Vec2 {
    this.tf = [this.tf[0] + TILT_SMOOTH * (raw[0] - this.tf[0]), this.tf[1] + TILT_SMOOTH * (raw[1] - this.tf[1])];
    return len(this.tf) < TILT_DEADZONE ? [0, 0] : this.tf;
  }

  inRing(ring: RingColor): boolean {
    const c = this.centres[ring];
    return Math.hypot(this.bubble.p[0] - c[0], this.bubble.p[1] - c[1]) <= IN_RING;
  }

  update(dtSec: number, rawTilt: Vec2, step: GyroStep | null): GyroEvents {
    const dt = Math.min(Math.max(dtSec, 0), MAX_DT);
    const tilt = this.filterTilt(rawTilt);
    this.bubble = stepBubble(this.bubble, tilt, dt);
    this.grace = Math.max(0, this.grace - dt);
    if (len(this.bubble.p) > 1) {
      const strike = this.grace <= 0;
      this.resetBubble();
      if (strike) this.grace = OFF_DISH_GRACE;
      return { offDish: strike, stepDone: false };
    }
    if (!step) return { offDish: false, stepDone: false };
    if (this.inRing(step.ring)) {
      this.holdSec += dt;
      if (this.holdSec >= step.holdSec) { this.holdSec = 0; return { offDish: false, stepDone: true }; }
    } else this.holdSec = 0;
    return { offDish: false, stepDone: false };
  }
}
