// SPEC section 12.
import { CLASSIC_TWISTS } from './classic';
import { isClassic } from './code';
import { pick, rngFor } from './rng';
import { moduleSet } from './rounds';
import type { ModuleId, Round, Twist } from './types';

export const TWIST_TEXT: Record<Twist, string> = {
  COUNT_FROM_RIGHT: 'Wires: count positions from the RIGHT. The first wire is the rightmost one.',
  SWAP_LIGHTS: 'Every rule that mentions ICE means VOX, and every rule that mentions VOX means ICE.',
  BATTERY_DRAIN: 'Count one battery fewer than you see (never below 0).',
  REVERSE_KEYPAD: 'Keypad: press in the opposite order from what the rule says.',
};

const ALL: Twist[] = ['COUNT_FROM_RIGHT', 'SWAP_LIGHTS', 'BATTERY_DRAIN', 'REVERSE_KEYPAD'];
const applicable = (mods: readonly ModuleId[]) => ALL.filter((t) => t !== 'REVERSE_KEYPAD' || mods.includes('keypad'));

export function twistsFor(code: string): Record<Round, Twist | null> {
  if (isClassic(code)) return { ...CLASSIC_TWISTS };
  const r = rngFor(`${code}|twists`);
  const t2 = pick(r, applicable(moduleSet(code, 2)));
  const t3 = pick(r, applicable(moduleSet(code, 3)).filter((t) => t !== t2));
  return { 1: null, 2: t2, 3: t3 };
}

export function twistBoxText(code: string): string {
  const t = twistsFor(code);
  return `Round 1: no twist. Round 2: ${TWIST_TEXT[t[2]!]} Round 3: ${TWIST_TEXT[t[3]!]}`;
}
