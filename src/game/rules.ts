// SPEC section 13: rule sets. CLASSIC-00 uses fixed rules; other codes are generated.
import { CLASSIC_RULES } from './classic';
import { isClassic } from './code';
import { genBatteries, genIndicators, genSerial } from './edgework';
import { ALL_PULSE_SEQS, PULSE_FREQS } from './modules/others';
import {
  applyAction, firingClause, genWiresOfLength, guaranteedColors, isValidCheckAction, isValidOtherwise,
} from './modules/wires';
import { int, pick, rngFor, shuffle, type Rng } from './rng';
import {
  GLYPHS, INDICATORS, RING_COLORS, TOOLS, WIRE_COLORS,
  type Cond, type EffectiveEdgework, type GyroRules, type KeypadRules, type PulseRules, type RuleSet,
  type ToolLockRules, type WireAction, type WireCheck, type WireColor, type WireCount, type WireRule, type WiresRules,
} from './types';

export const BALANCE_SAMPLES = 4000;
export const BALANCE = { check1: [0.12, 0.5], check2: [0.12, 0.45], otherwise: [0.15, 0.55] } as const;
const MAX_CANDIDATES = 500;

// ---------- wires ----------
function randomWireCond(r: Rng): Cond {
  const c = pick(r, WIRE_COLORS);
  switch (int(r, 7)) {
    case 0: return { t: 'hasColor', c };
    case 1: return { t: 'exactly', c, k: pick(r, [1, 2] as const) };
    case 2: return { t: 'noColor', c };
    case 3: return { t: 'firstIs', c };
    case 4: return { t: 'lastIs', c };
    case 5: return { t: 'firstLastSame' };
    default: {
      const b = pick(r, WIRE_COLORS.filter((x) => x !== c));
      return { t: 'moreThan', a: c, b };
    }
  }
}

function randomEdgeCond(r: Rng): Cond {
  switch (int(r, 5)) {
    case 0: return { t: pick(r, ['serialEven', 'serialOdd'] as const) };
    case 1: return { t: pick(r, ['serialVowel', 'serialNoVowel'] as const) };
    case 2: return { t: 'batteriesAtLeast', k: pick(r, [1, 2, 3] as const) };
    case 3: return { t: 'lit', L: pick(r, INDICATORS) };
    default: return { t: 'unlit', L: pick(r, INDICATORS) };
  }
}

function checkActions(conds: Cond[], n: number): WireAction[] {
  const out: WireAction[] = [];
  for (let k = 1; k <= n; k++) out.push({ t: 'pos', k });
  out.push({ t: 'last' });
  for (const c of guaranteedColors(conds)) out.push({ t: 'firstOf', c }, { t: 'lastOf', c });
  for (const c of conds) if (c.t === 'exactly' && c.k === 2) out.push({ t: 'secondOf', c: c.c });
  return out;
}

function randomCheck(r: Rng, n: number): WireCheck {
  const conds: Cond[] = [randomWireCond(r)];
  if (r() < 0.5) {
    const second = r() < 0.5 ? randomEdgeCond(r) : randomWireCond(r);
    if (JSON.stringify(second) !== JSON.stringify(conds[0])) conds.push(second);
  }
  return { conds, action: pick(r, checkActions(conds, n)) };
}

function randomOtherwise(r: Rng, n: number): WireAction {
  const opts: WireAction[] = [];
  for (let k = 1; k <= n; k++) opts.push({ t: 'pos', k });
  opts.push({ t: 'last' });
  for (const c of WIRE_COLORS) opts.push({ t: 'lastNot', c });
  return pick(r, opts);
}

const positional = (a: WireAction, n: number): number | null => (a.t === 'pos' ? a.k : a.t === 'last' ? n : null);

export function hasDuplicatePositional(rule: WireRule, n: number): boolean {
  const ps = [rule.checks[0].action, rule.checks[1].action, rule.otherwise]
    .map((a) => positional(a, n)).filter((p): p is number => p !== null);
  return new Set(ps).size !== ps.length;
}

export function isValidWireRule(rule: WireRule, n: number): boolean {
  return rule.checks.every((c) => c.conds.length >= 1 && c.conds.length <= 2 && isValidCheckAction(c, n))
    && isValidOtherwise(rule.otherwise, n);
}

export interface SimBomb { wires: WireColor[]; e: EffectiveEdgework }

const simCache = new Map<string, SimBomb[]>();
/** 4 000 simulated bombs with exactly n wires from rngFor(CODE|balance|n). */
export function balanceBombs(code: string, n: number): SimBomb[] {
  const key = `${code}|balance|${n}`;
  let out = simCache.get(key);
  if (out) return out;
  const r = rngFor(key);
  out = [];
  for (let i = 0; i < BALANCE_SAMPLES; i++) {
    const wires = genWiresOfLength(r, n);
    const serial = genSerial(r);
    const b = genBatteries(r);
    const lit = genIndicators(r);
    out.push({ wires, e: { serial, batteries: b.left + b.right, lit } });
  }
  if (simCache.size > 64) simCache.clear();
  simCache.set(key, out);
  return out;
}

export function fireRates(rule: WireRule, bombs: readonly SimBomb[]): [number, number, number] {
  const counts = [0, 0, 0];
  for (const b of bombs) counts[firingClause(rule, b.wires, b.e)]++;
  return counts.map((c) => c / bombs.length) as [number, number, number];
}

export function inBalance(rates: readonly number[]): boolean {
  const [a, b, c] = rates;
  return a >= BALANCE.check1[0] && a <= BALANCE.check1[1]
    && b >= BALANCE.check2[0] && b <= BALANCE.check2[1]
    && c >= BALANCE.otherwise[0] && c <= BALANCE.otherwise[1];
}

export function generateWireRule(code: string, r: Rng, n: WireCount, warn = true): WireRule {
  const bombs = balanceBombs(code, n);
  for (let i = 0; i < MAX_CANDIDATES; i++) {
    const rule: WireRule = { checks: [randomCheck(r, n), randomCheck(r, n)], otherwise: randomOtherwise(r, n) };
    if (!isValidWireRule(rule, n) || hasDuplicatePositional(rule, n)) continue;
    // Every simulated bomb must resolve to a real wire.
    if (!inBalance(fireRates(rule, bombs))) continue;
    if (bombs.some((b) => {
      const cl = firingClause(rule, b.wires, b.e);
      return applyAction(cl === 2 ? rule.otherwise : rule.checks[cl].action, b.wires) < 1;
    })) continue;
    return rule;
  }
  if (warn) console.warn(`[rules] no balanced wire rule for ${code} n=${n}; using classic`);
  return CLASSIC_RULES.wires[n];
}

function generateWires(code: string): WiresRules {
  const r = rngFor(`${code}|rules|wires`);
  return { 3: generateWireRule(code, r, 3), 4: generateWireRule(code, r, 4), 5: generateWireRule(code, r, 5) };
}

// ---------- other modules ----------
function generateKeypad(code: string): KeypadRules {
  const r = rngFor(`${code}|rules|keypad`);
  const nums = shuffle(r, Array.from({ length: 12 }, (_, i) => i + 1));
  const numbers = Object.fromEntries(GLYPHS.map((g, i) => [g, nums[i]])) as KeypadRules['numbers'];
  return { numbers, reverseIf: pick(r, INDICATORS) };
}

function generatePulse(code: string): PulseRules {
  const r = rngFor(`${code}|rules|pulse`);
  const seqs = shuffle(r, ALL_PULSE_SEQS).slice(0, 8);
  const freqs = shuffle(r, PULSE_FREQS);
  return {
    table: seqs.map((seq, i) => ({ seq, freq: freqs[i] })),
    k: pick(r, [2, 3, 4] as const),
    add: pick(r, [10, 15, 20] as const),
  };
}

function generateGyro(code: string): GyroRules {
  const r = rngFor(`${code}|rules|gyro`);
  const holds = [4, 5, 6, 7, 8];
  const low = [{ ring: pick(r, RING_COLORS), holdSec: pick(r, holds) }];
  const mid = [{ ring: pick(r, RING_COLORS), holdSec: pick(r, holds) }];
  const two = shuffle(r, RING_COLORS).slice(0, 2);
  const high = two.map((ring) => ({ ring, holdSec: pick(r, [4, 5]) }));
  return { low, mid, high };
}

function generateToolLock(code: string): ToolLockRules {
  const r = rngFor(`${code}|rules|toollock`);
  const column = pick(r, INDICATORS);
  const t = shuffle(r, TOOLS);
  return {
    column,
    grid: { bolt: { lit: t[0], unlit: t[1] }, drop: { lit: t[2], unlit: t[3] }, eye: { lit: t[4], unlit: t[5] } },
  };
}

const ruleCache = new Map<string, RuleSet>();

export function generateRules(code: string): RuleSet {
  const hit = ruleCache.get(code);
  if (hit) return hit;
  const rules: RuleSet = isClassic(code)
    ? { code, ...structuredClone(CLASSIC_RULES) }
    : {
        code,
        wires: generateWires(code),
        keypad: generateKeypad(code),
        pulse: generatePulse(code),
        gyro: generateGyro(code),
        toollock: generateToolLock(code),
      };
  if (ruleCache.size > 32) ruleCache.clear();
  ruleCache.set(code, rules);
  return rules;
}
