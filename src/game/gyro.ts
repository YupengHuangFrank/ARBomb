// SPEC sections 11.4 and 17: bubble physics, phone tilt and hold logic. Pure; the caller supplies time and gravity.
import { IN_RING } from './modules/others';
import type { GyroStep, RingColor } from './types';

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export const TILT_SMOOTH = 0.25;
export const TILT_DEADZONE = 0.03;
/** Dish radii per unit of tilt (sine of the tilt angle): the rim is reached at sin(30°) = 0.5. */
export const TILT_GAIN = 2;
export const SPRING = 25;
export const DAMP = 8;
export const MAX_DT = 0.05;
export const OFF_DISH_GRACE = 1.0;

export interface BubbleState { p: Vec2; v: Vec2 }

/**
 * One physics step, a marble in a bowl: it is pulled toward its rest point TILT_GAIN · tilt (the downhill side),
 * acc = 25 · (2 · tilt − p) − 8 · v (dt clamped to 0.05 s). Steady tilt → steady position, so it never runs away.
 */
export function stepBubble(s: BubbleState, tilt: Vec2, dtSec: number): BubbleState {
  const dt = Math.min(Math.max(dtSec, 0), MAX_DT);
  const ax = SPRING * (TILT_GAIN * tilt[0] - s.p[0]) - DAMP * s.v[0];
  const ay = SPRING * (TILT_GAIN * tilt[1] - s.p[1]) - DAMP * s.v[1];
  const v: Vec2 = [s.v[0] + ax * dt, s.v[1] + ay * dt];
  return { v, p: [s.p[0] + v[0] * dt, s.p[1] + v[1] * dt] };
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 | null => { const l = Math.hypot(a[0], a[1], a[2]); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : null; };
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * SPEC 17: how far the phone has tilted since START, as a downhill vector in dish coordinates (length = sine of the
 * tilt angle). g0 = gravity in the camera frame at START, g = gravity now; plateX/plateY = the plate's x and y axes
 * in the camera frame. Only the plate's turn on screen is used, so errors in the tracked plate tilt do not matter.
 */
export function phoneTilt(g0: Vec3, g: Vec3, plateX: Vec3, plateY: Vec3): Vec2 {
  const b = unit(g0), n = unit(g);
  if (!b || !n) return [0, 0];
  // Plane at right angles to the START gravity: e1 ≈ screen right, e2 ≈ screen up.
  let e1 = unit([1 - b[0] * b[0], -b[0] * b[1], -b[0] * b[2]]);
  if (!e1 || Math.abs(b[0]) > 0.98) e1 = unit(cross([0, 1, 0], b));
  if (!e1) return [0, 0];
  const e2 = cross(e1, b);
  const sx = dot(n, e1), sy = dot(n, e2);
  // Best-fit turn of the plate axes on screen (2-D Procrustes), then turn the screen vector into dish axes.
  const c0 = plateX[0] + plateY[1], s0 = plateX[1] - plateY[0];
  const L = Math.hypot(c0, s0);
  if (L < 1e-6) return [0, 0];
  const c = c0 / L, s = s0 / L;
  return [c * sx + s * sy, -s * sx + c * sy];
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
