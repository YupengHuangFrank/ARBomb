// SPEC section 11.1: Wires.
import { hasVowel, lastDigit } from '../edgework';
import { int, pick, type Rng } from '../rng';
import {
  WIRE_COLORS, type Cond, type EffectiveEdgework, type Twist, type WireAction, type WireColor,
  type WireCheck, type WireCount, type WireRule,
} from '../types';

// ---------- bomb data ----------
export function genWires(r: Rng): WireColor[] {
  return genWiresOfLength(r, 3 + int(r, 3));
}

/** A non-monochrome wire list of a given length (re-roll the whole set if monochrome). */
export function genWiresOfLength(r: Rng, n: number): WireColor[] {
  for (;;) {
    const ws = Array.from({ length: n }, () => pick(r, WIRE_COLORS));
    if (!ws.every((w) => w === ws[0])) return ws;
  }
}

// ---------- evaluation ----------
const count = (ws: readonly WireColor[], c: WireColor) => ws.filter((w) => w === c).length;

export function evalCond(cond: Cond, ws: readonly WireColor[], e: EffectiveEdgework): boolean {
  switch (cond.t) {
    case 'hasColor': return count(ws, cond.c) > 0;
    case 'exactly': return count(ws, cond.c) === cond.k;
    case 'noColor': return count(ws, cond.c) === 0;
    case 'firstIs': return ws[0] === cond.c;
    case 'lastIs': return ws[ws.length - 1] === cond.c;
    case 'firstLastSame': return ws[0] === ws[ws.length - 1];
    case 'moreThan': return count(ws, cond.a) > count(ws, cond.b);
    case 'serialEven': return lastDigit(e.serial) % 2 === 0;
    case 'serialOdd': return lastDigit(e.serial) % 2 === 1;
    case 'serialVowel': return hasVowel(e.serial);
    case 'serialNoVowel': return !hasVowel(e.serial);
    case 'batteriesAtLeast': return e.batteries >= cond.k;
    case 'lit': return e.lit[cond.L];
    case 'unlit': return !e.lit[cond.L];
  }
}

/** 1-based index into `ws`, or 0 if the action cannot apply (never happens for valid rules). */
export function applyAction(a: WireAction, ws: readonly WireColor[]): number {
  const n = ws.length;
  switch (a.t) {
    case 'pos': return a.k <= n ? a.k : 0;
    case 'last': return n;
    case 'firstOf': return ws.indexOf(a.c) + 1;
    case 'lastOf': return ws.lastIndexOf(a.c) + 1;
    case 'secondOf': {
      const first = ws.indexOf(a.c);
      return first < 0 ? 0 : ws.indexOf(a.c, first + 1) + 1;
    }
    case 'lastNot': {
      for (let i = n - 1; i >= 0; i--) if (ws[i] !== a.c) return i + 1;
      return 0;
    }
  }
}

/** Which clause fires: 0 = check1, 1 = check2, 2 = otherwise. */
export function firingClause(rule: WireRule, ws: readonly WireColor[], e: EffectiveEdgework): 0 | 1 | 2 {
  if (rule.checks[0].conds.every((c) => evalCond(c, ws, e))) return 0;
  if (rule.checks[1].conds.every((c) => evalCond(c, ws, e))) return 1;
  return 2;
}

function evalRule(rule: WireRule, ws: readonly WireColor[], e: EffectiveEdgework): number {
  const clause = firingClause(rule, ws, e);
  const action = clause === 2 ? rule.otherwise : rule.checks[clause].action;
  return applyAction(action, ws);
}

/** Answer: 1-based position in the DISPLAYED left-to-right order. */
export function wiresAnswer(
  ws: readonly WireColor[], rules: Record<WireCount, WireRule>, e: EffectiveEdgework, twist: Twist | null,
): number {
  const n = ws.length as WireCount;
  if (twist === 'COUNT_FROM_RIGHT') {
    const i = evalRule(rules[n], [...ws].reverse(), e);
    return n + 1 - i;
  }
  return evalRule(rules[n], ws, e);
}

// ---------- manual text ----------
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth'];
const NUM_WORDS = ['zero', 'one', 'two', 'three'];

export function condText(c: Cond): string {
  switch (c.t) {
    case 'hasColor': return `there is at least one ${c.c} wire`;
    case 'exactly': return c.k === 1 ? `there is exactly one ${c.c} wire` : `there are exactly two ${c.c} wires`;
    case 'noColor': return `there are no ${c.c} wires`;
    case 'firstIs': return `the first wire is ${c.c}`;
    case 'lastIs': return `the last wire is ${c.c}`;
    case 'firstLastSame': return 'the first and last wires are the same colour';
    case 'moreThan': return `there are more ${c.a} wires than ${c.b} wires`;
    case 'serialEven': return "the serial number's last digit is even";
    case 'serialOdd': return "the serial number's last digit is odd";
    case 'serialVowel': return 'the serial number contains a vowel (A, E or U)';
    case 'serialNoVowel': return 'the serial number does not contain a vowel (A, E or U)';
    case 'batteriesAtLeast': return `the bomb has ${c.k} or more batteries`;
    case 'lit': return `the ${c.L} light is lit`;
    case 'unlit': return `the ${c.L} light is unlit`;
  }
}

export function actionText(a: WireAction, n: number): string {
  switch (a.t) {
    case 'pos': return n === 3 && a.k === 2 ? 'cut the middle wire' : `cut the ${ORDINALS[a.k - 1]} wire`;
    case 'last': return 'cut the last wire';
    case 'firstOf': return `cut the first ${a.c} wire`;
    case 'lastOf': return `cut the last ${a.c} wire`;
    case 'secondOf': return `cut the second ${a.c} wire`;
    case 'lastNot': return `cut the last wire that is not ${a.c}`;
  }
}

export const checkConditionText = (chk: WireCheck) => chk.conds.map(condText).join(' and ');

/** Full manual sentences for one wire count. */
export function wireRuleSentences(rule: WireRule, n: number): string[] {
  const [c1, c2] = rule.checks;
  return [
    `If ${checkConditionText(c1)}, ${actionText(c1.action, n)}.`,
    `Otherwise, if ${checkConditionText(c2)}, ${actionText(c2.action, n)}.`,
    `Otherwise, ${actionText(rule.otherwise, n)}.`,
  ];
}

export { NUM_WORDS };

// ---------- validity ----------
/** Colours that a check's conditions guarantee are present. */
export function guaranteedColors(conds: readonly Cond[]): WireColor[] {
  const out: WireColor[] = [];
  for (const c of conds) {
    if (c.t === 'hasColor' || c.t === 'exactly' || c.t === 'firstIs' || c.t === 'lastIs') out.push(c.c);
    if (c.t === 'moreThan') out.push(c.a);
  }
  return [...new Set(out)];
}

export function isValidCheckAction(chk: WireCheck, n: number): boolean {
  const a = chk.action;
  switch (a.t) {
    case 'pos': return a.k >= 1 && a.k <= n;
    case 'last': return true;
    case 'firstOf': case 'lastOf': return guaranteedColors(chk.conds).includes(a.c);
    case 'secondOf': return chk.conds.some((c) => c.t === 'exactly' && c.k === 2 && c.c === a.c);
    case 'lastNot': return false; // otherwise-clause only
  }
}

export function isValidOtherwise(a: WireAction, n: number): boolean {
  return (a.t === 'pos' && a.k >= 1 && a.k <= n) || a.t === 'last' || a.t === 'lastNot';
}
