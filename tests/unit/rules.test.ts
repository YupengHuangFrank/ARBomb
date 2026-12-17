import { describe, expect, test } from 'vitest';
import { balanceBombs, fireRates, generateRules, hasDuplicatePositional, inBalance, isValidWireRule } from '../../src/game/rules';
import { ALL_PULSE_SEQS, seqKey } from '../../src/game/modules/others';
import { GLYPHS, TOOLS, type WireCount } from '../../src/game/types';
import { testCodes } from './helpers';

const NS: WireCount[] = [3, 4, 5];

describe('rule generator', () => {
  test('200 codes: valid rule sets, deterministic', () => {
    for (const code of testCodes(200, 'rules')) {
      const r = generateRules(code);
      for (const n of NS) {
        expect(isValidWireRule(r.wires[n], n)).toBe(true);
        expect(hasDuplicatePositional(r.wires[n], n)).toBe(false);
      }
      expect(Object.values(r.keypad.numbers).sort((a, b) => a - b)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
      expect(Object.keys(r.keypad.numbers).sort()).toEqual([...GLYPHS].sort());
      expect(r.pulse.table).toHaveLength(8);
      expect(new Set(r.pulse.table.map((t) => seqKey(t.seq))).size).toBe(8);
      expect(r.pulse.table.every((t) => ALL_PULSE_SEQS.some((s) => seqKey(s) === seqKey(t.seq)))).toBe(true);
      expect(r.pulse.table.map((t) => t.freq).sort()).toEqual([310, 325, 340, 355, 370, 385, 400, 415]);
      expect(r.gyro.low).toHaveLength(1); expect(r.gyro.mid).toHaveLength(1); expect(r.gyro.high).toHaveLength(2);
      expect(r.gyro.high[0].ring).not.toBe(r.gyro.high[1].ring);
      expect(r.gyro.high.every((s) => s.holdSec === 4 || s.holdSec === 5)).toBe(true);
      const tools = Object.values(r.toollock.grid).flatMap((c) => [c.lit, c.unlit]);
      expect(tools.sort()).toEqual([...TOOLS].sort());
    }
  });

  test('determinism across calls', () => {
    const a = JSON.stringify(generateRules('EMBER-42'));
    expect(JSON.stringify(generateRules('EMBER-42'))).toBe(a);
  });

  test('balance window for 50 codes', () => {
    for (const code of testCodes(50, 'balance')) {
      const r = generateRules(code);
      for (const n of NS) {
        const rates = fireRates(r.wires[n], balanceBombs(code, n));
        expect(inBalance(rates), `${code} n=${n} ${rates}`).toBe(true);
      }
    }
  });

  test('classic fire rates match the measured values', () => {
    const r = generateRules('CLASSIC-00');
    const near = (x: number, y: number) => expect(Math.abs(x - y)).toBeLessThan(0.03);
    const [a3, b3, c3] = fireRates(r.wires[3], balanceBombs('CLASSIC-00', 3));
    near(a3, 0.25); near(b3, 0.13); near(c3, 0.62);
    const [a5, b5, c5] = fireRates(r.wires[5], balanceBombs('CLASSIC-00', 5));
    near(a5, 0.08); near(b5, 0.35); near(c5, 0.57);
  });
});
