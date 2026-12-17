// SPEC sections 11.2 to 11.5: keypad, pulse, gyro, tool lock (bomb data + answers + manual text).
import { pick, shuffle, type Rng } from '../rng';
import {
  GLYPHS, LOCK_ICONS, PULSE_COLORS, RING_COLORS,
  type EffectiveEdgework, type Glyph, type GyroBucket, type GyroRules, type GyroStep, type KeypadRules,
  type LockIcon, type PulseRules, type PulseSeq, type RingColor, type Tool, type ToolLockRules, type Twist,
} from '../types';

// ---------- Keypad ----------
export function genKeypad(r: Rng): Glyph[] {
  return shuffle(r, GLYPHS).slice(0, 4);
}

export function keypadAnswer(keys: readonly Glyph[], rules: KeypadRules, e: EffectiveEdgework, twist: Twist | null): Glyph[] {
  const asc = [...keys].sort((a, b) => rules.numbers[a] - rules.numbers[b]);
  let desc = e.lit[rules.reverseIf];
  if (twist === 'REVERSE_KEYPAD') desc = !desc;
  return desc ? asc.reverse() : asc;
}

export const keypadRuleText = (rules: KeypadRules) =>
  `Press the keys from the lowest number to the highest. If the ${rules.reverseIf} light is lit, press them from highest to lowest.`;

// ---------- Pulse ----------
/** All 24 non-monochrome sequences in canonical order (red, blue, white nested). */
export const ALL_PULSE_SEQS: PulseSeq[] = (() => {
  const out: PulseSeq[] = [];
  for (const a of PULSE_COLORS) for (const b of PULSE_COLORS) for (const c of PULSE_COLORS) {
    if (!(a === b && b === c)) out.push([a, b, c]);
  }
  return out;
})();
export const PULSE_FREQS = [310, 325, 340, 355, 370, 385, 400, 415] as const;
export const DIAL_MIN = 300, DIAL_MAX = 460, DIAL_STEP = 5;

export const seqKey = (s: PulseSeq) => s.join('-');

export function genPulse(r: Rng, rules: PulseRules): PulseSeq {
  return pick(r, rules.table).seq;
}

export function pulseAnswer(seq: PulseSeq, rules: PulseRules, e: EffectiveEdgework): number {
  const row = rules.table.find((t) => seqKey(t.seq) === seqKey(seq));
  if (!row) throw new Error(`Pulse sequence ${seqKey(seq)} is not in the rule table`);
  return row.freq + (e.batteries >= rules.k ? rules.add : 0);
}

export const formatFreq = (hundredths: number) => `${Math.floor(hundredths / 100)}.${String(hundredths % 100).padStart(2, '0')}`;

export const pulseRuleText = (rules: PulseRules) =>
  `Find the sequence. Set the dial to its frequency. If the bomb has ${rules.k} or more batteries, add ${formatFreq(rules.add)} first. Press SEND.`;

/** Table rows sorted by first colour, then second, then third (red, blue, white order). */
export function sortedPulseTable(rules: PulseRules) {
  const idx = (c: string) => PULSE_COLORS.indexOf(c as never);
  return [...rules.table].sort((x, y) => {
    for (let i = 0; i < 3; i++) { const d = idx(x.seq[i]) - idx(y.seq[i]); if (d) return d; }
    return 0;
  });
}

// ---------- Gyro ----------
export const RING_DISTANCE = 0.55;
export const RING_RADIUS = 0.2;
export const BUBBLE_RADIUS = 0.06;
export const IN_RING = RING_RADIUS - BUBBLE_RADIUS; // 0.14

export function genGyro(r: Rng): { offsetDeg: number; order: RingColor[] } {
  const offsetDeg = Math.floor(r() * 360);
  const order = shuffle(r, RING_COLORS);
  return { offsetDeg, order };
}

/** Ring centres in dish units (dish radius 1), keyed by colour. */
export function ringCentres(g: { offsetDeg: number; order: RingColor[] }): Record<RingColor, [number, number]> {
  const out = {} as Record<RingColor, [number, number]>;
  g.order.forEach((c, i) => {
    const a = ((g.offsetDeg + 120 * i) * Math.PI) / 180;
    out[c] = [RING_DISTANCE * Math.cos(a), RING_DISTANCE * Math.sin(a)];
  });
  return out;
}

export const gyroBucket = (batteries: number): GyroBucket => (batteries <= 1 ? 'low' : batteries <= 3 ? 'mid' : 'high');
export const GYRO_BUCKET_LABELS: Record<GyroBucket, string> = { low: '0 or 1 batteries', mid: '2 or 3 batteries', high: '4 batteries' };

export function gyroAnswer(rules: GyroRules, e: EffectiveEdgework): GyroStep[] {
  return rules[gyroBucket(e.batteries)];
}

export const gyroStepsText = (steps: readonly GyroStep[]) =>
  steps.map((s) => `${s.ring} ${s.holdSec} s`).join(', then ');

// ---------- Tool lock ----------
export function genToolLock(r: Rng): LockIcon {
  return pick(r, LOCK_ICONS);
}

export function toolLockAnswer(icon: LockIcon, rules: ToolLockRules, e: EffectiveEdgework): Tool {
  return e.lit[rules.column] ? rules.grid[icon].lit : rules.grid[icon].unlit;
}
