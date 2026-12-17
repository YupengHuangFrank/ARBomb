// SPEC section 10.1.
import { int, rngFor, weighted, type Rng } from './rng';
import type { Edgework, EffectiveEdgework, Indicator, Twist } from './types';

export const SERIAL_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXZ0123456789';
export const VOWELS = ['A', 'E', 'U'];

export function genSerial(r: Rng): string {
  let s = '';
  for (let i = 0; i < 5; i++) s += SERIAL_CHARS[int(r, SERIAL_CHARS.length)];
  return s + String(int(r, 10));
}

export function genBatteries(r: Rng): { left: number; right: number } {
  const total = weighted(r, [[0, 10], [1, 20], [2, 30], [3, 25], [4, 15]]);
  let left = 0, right = 0;
  for (let i = 0; i < total; i++) {
    const goLeft = r() < 0.5;
    if (goLeft ? left < 3 : right >= 3) left++; else right++;
  }
  return { left, right };
}

export function genIndicators(r: Rng): Record<Indicator, boolean> {
  const ICE = r() < 0.5;
  const VOX = r() < 0.5;
  return { ICE, VOX };
}

/** Generate the edgework for one bomb; each part has its own RNG (section 7). */
export function genEdgework(prefix: string): Edgework {
  return {
    serial: genSerial(rngFor(`${prefix}|serial`)),
    batteries: genBatteries(rngFor(`${prefix}|batteries`)),
    lit: genIndicators(rngFor(`${prefix}|indicators`)),
  };
}

export const lastDigit = (serial: string) => Number(serial[serial.length - 1]);
export const hasVowel = (serial: string) => [...serial].some((ch) => VOWELS.includes(ch));
export const totalBatteries = (e: Edgework) => e.batteries.left + e.batteries.right;

/** Apply twists to edgework (section 12). */
export function effectiveEdgework(e: Edgework, twist: Twist | null): EffectiveEdgework {
  let batteries = totalBatteries(e);
  let lit = { ...e.lit };
  if (twist === 'BATTERY_DRAIN') batteries = Math.max(0, batteries - 1);
  if (twist === 'SWAP_LIGHTS') lit = { ICE: e.lit.VOX, VOX: e.lit.ICE };
  return { serial: e.serial, batteries, lit };
}
