// SPEC section 9.2. Remaining time is computed from timestamps, never decremented.
export const ROUND_MS = 300_000;
const RATE_X4 = [4, 5, 6]; // clock rate x4: 1.0, 1.25, 1.5 (integer maths)

/** Remaining ms at `now`, given the start time and strike timestamps (integers, may be negative). */
export function remainingMs(startedAt: number, strikeTimes: readonly number[], now: number): number {
  const strikes = [...strikeTimes].sort((a, b) => a - b);
  let used4 = 0;
  let prev = startedAt;
  let i = 0;
  for (; i < strikes.length && strikes[i] <= now; i++) {
    const t = Math.max(strikes[i], prev);
    used4 += (t - prev) * RATE_X4[Math.min(i, 2)];
    prev = t;
  }
  if (now > prev) used4 += (now - prev) * RATE_X4[Math.min(i, 2)];
  return ROUND_MS - Math.ceil(used4 / 4);
}

/** m:ss, rounded down to whole seconds, never negative. */
export function formatClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const wholeSeconds = (ms: number) => Math.max(0, Math.floor(ms / 1000));
