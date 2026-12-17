// CLASSIC-00 rules and twists (SPEC sections 11 and 12), reproducing the design doc exactly.
import type { RuleSet, Twist } from './types';

export const CLASSIC_RULES: Omit<RuleSet, 'code'> = {
  wires: {
    3: {
      checks: [
        { conds: [{ t: 'hasColor', c: 'yellow' }, { t: 'serialEven' }], action: { t: 'firstOf', c: 'yellow' } },
        { conds: [{ t: 'firstLastSame' }], action: { t: 'pos', k: 2 } },
      ],
      otherwise: { t: 'pos', k: 1 },
    },
    4: {
      checks: [
        { conds: [{ t: 'exactly', c: 'black', k: 2 }], action: { t: 'secondOf', c: 'black' } },
        { conds: [{ t: 'batteriesAtLeast', k: 2 }, { t: 'noColor', c: 'white' }], action: { t: 'pos', k: 3 } },
      ],
      otherwise: { t: 'lastNot', c: 'red' },
    },
    5: {
      checks: [
        { conds: [{ t: 'serialVowel' }, { t: 'lastIs', c: 'blue' }], action: { t: 'pos', k: 4 } },
        { conds: [{ t: 'moreThan', a: 'yellow', b: 'blue' }], action: { t: 'firstOf', c: 'yellow' } },
      ],
      otherwise: { t: 'pos', k: 2 },
    },
  },
  keypad: {
    numbers: {
      Waves: 1, Comb: 2, Fork: 3, Crown: 4, Spiral: 5, Anchor: 6,
      Ladder: 7, Kite: 8, Bowtie: 9, Star: 10, Eye: 11, Moon: 12,
    },
    reverseIf: 'VOX',
  },
  pulse: {
    table: [
      { seq: ['red', 'red', 'blue'], freq: 310 },
      { seq: ['red', 'blue', 'blue'], freq: 325 },
      { seq: ['blue', 'white', 'red'], freq: 340 },
      { seq: ['white', 'white', 'blue'], freq: 355 },
      { seq: ['blue', 'red', 'white'], freq: 370 },
      { seq: ['red', 'white', 'white'], freq: 385 },
      { seq: ['white', 'blue', 'red'], freq: 400 },
      { seq: ['blue', 'blue', 'white'], freq: 415 },
    ],
    k: 3,
    add: 15,
  },
  gyro: {
    low: [{ ring: 'blue', holdSec: 5 }],
    mid: [{ ring: 'yellow', holdSec: 8 }],
    high: [{ ring: 'red', holdSec: 5 }, { ring: 'blue', holdSec: 5 }],
  },
  toollock: {
    column: 'ICE',
    grid: {
      bolt: { lit: 'Fuse', unlit: 'Magnet' },
      drop: { lit: 'Torch', unlit: 'Key' },
      eye: { lit: 'Scanner', unlit: 'Cutter' },
    },
  },
};

export const CLASSIC_TWISTS: Record<1 | 2 | 3, Twist | null> = { 1: null, 2: 'COUNT_FROM_RIGHT', 3: 'SWAP_LIGHTS' };
