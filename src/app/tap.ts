// SPEC section 18: tap gesture filter and screen-space targeting. Pure functions.
export const TAP_MAX_MS = 600;
export const TAP_MAX_MOVE = 12;
export const TAP_RADIUS = 48;

export interface ScreenPoint<T> { id: T; x: number; y: number }

export function isTap(downMs: number, upMs: number, dx: number, dy: number): boolean {
  return upMs - downMs < TAP_MAX_MS && Math.hypot(dx, dy) < TAP_MAX_MOVE;
}

/** Nearest element within `radius` CSS px of the tap, or null. */
export function pickNearest<T>(points: readonly ScreenPoint<T>[], x: number, y: number, radius = TAP_RADIUS): T | null {
  let best: T | null = null;
  let bestD = radius;
  for (const p of points) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d <= bestD) { bestD = d; best = p.id; }
  }
  return best;
}
