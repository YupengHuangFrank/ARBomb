// SPEC 26.1: the 24 CLASSIC-00 test vectors. Never edit a vector to make a test pass.
import { describe, expect, test } from 'vitest';
import { generateRules } from '../../src/game/rules';
import { effectiveEdgework } from '../../src/game/edgework';
import { wiresAnswer } from '../../src/game/modules/wires';
import { gyroAnswer, keypadAnswer, pulseAnswer, toolLockAnswer } from '../../src/game/modules/others';
import type { Glyph, PulseSeq, Twist, WireColor } from '../../src/game/types';
import { edge } from './helpers';

const R = generateRules('CLASSIC-00');
const W = (ws: string, e: Parameters<typeof edge>[0], twist: Twist | null = null) =>
  wiresAnswer(ws.split(', ') as WireColor[], R.wires, effectiveEdgework(edge(e), twist), twist);
const K = (e: Parameters<typeof edge>[0], twist: Twist | null = null) =>
  keypadAnswer(['Moon', 'Fork', 'Kite', 'Waves'] as Glyph[], R.keypad, effectiveEdgework(edge(e), twist), twist);
const P = (b: number, twist: Twist | null = null) =>
  pulseAnswer(['blue', 'white', 'red'] as PulseSeq, R.pulse, effectiveEdgework(edge({ batteries: b }), twist));
const G = (b: number, twist: Twist | null = null) =>
  gyroAnswer(R.gyro, effectiveEdgework(edge({ batteries: b }), twist)).map((s) => `${s.ring} ${s.holdSec} s`).join(', then ');

describe('CLASSIC-00 vectors', () => {
  test('1', () => expect(W('yellow, red, blue', { serial: 'BCDFG4' })).toBe(1));
  test('2', () => expect(W('red, blue, red', { serial: 'BCDFG7' })).toBe(2));
  test('3', () => expect(W('blue, white, black', { serial: 'BCDFG2' })).toBe(1));
  test('4', () => expect(W('black, red, black, blue', {})).toBe(3));
  test('5', () => expect(W('red, blue, yellow, red', { batteries: 2 })).toBe(3));
  test('6', () => expect(W('red, white, blue, red', { batteries: 3 })).toBe(3));
  test('7', () => { for (let d = 0; d < 10; d++) expect(W('red, red, yellow, white, blue', { serial: `KA3B9${d}` })).toBe(4); });
  test('8', () => expect(W('yellow, yellow, blue, red, black', { serial: 'BCDFG2' })).toBe(1));
  test('9', () => expect(W('blue, blue, red, white, black', { serial: 'BCDFG2' })).toBe(2));
  test('10', () => expect(W('black, red, black, blue', {}, 'COUNT_FROM_RIGHT')).toBe(1));
  test('11', () => expect(K({ VOX: false })).toEqual(['Waves', 'Fork', 'Kite', 'Moon']));
  test('12', () => expect(K({ VOX: true })).toEqual(['Moon', 'Kite', 'Fork', 'Waves']));
  test('13', () => expect(K({ VOX: true }, 'REVERSE_KEYPAD')).toEqual(['Waves', 'Fork', 'Kite', 'Moon']));
  test('14', () => expect(K({ ICE: true, VOX: false }, 'SWAP_LIGHTS')).toEqual(['Moon', 'Kite', 'Fork', 'Waves']));
  test('15', () => expect(P(2)).toBe(340));
  test('16', () => expect(P(3)).toBe(355));
  test('17', () => expect(P(3, 'BATTERY_DRAIN')).toBe(340));
  test('18', () => expect(G(1)).toBe('blue 5 s'));
  test('19', () => expect(G(3)).toBe('yellow 8 s'));
  test('20', () => expect(G(4)).toBe('red 5 s, then blue 5 s'));
  test('21', () => expect(G(4, 'BATTERY_DRAIN')).toBe('yellow 8 s'));
  test('22', () => expect(toolLockAnswer('bolt', R.toollock, effectiveEdgework(edge({ ICE: true }), null))).toBe('Fuse'));
  test('23', () => expect(toolLockAnswer('drop', R.toollock, effectiveEdgework(edge({ ICE: false }), null))).toBe('Key'));
  test('24', () => expect(toolLockAnswer('eye', R.toollock, effectiveEdgework(edge({ ICE: true, VOX: false }), 'SWAP_LIGHTS'), )).toBe('Cutter'));
});
