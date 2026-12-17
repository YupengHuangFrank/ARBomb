import { describe, expect, test } from 'vitest';
import { computeAnswers, generateBomb, setupRound } from '../../src/game/bomb';
import { effectiveEdgework, SERIAL_CHARS } from '../../src/game/edgework';
import { moduleSet } from '../../src/game/rounds';
import { generateRules } from '../../src/game/rules';
import { twistsFor } from '../../src/game/twists';
import { ALL_PULSE_SEQS } from '../../src/game/modules/others';
import type { Round, Team } from '../../src/game/types';
import { testCodes } from './helpers';

const combos: [Team, Round][] = [['A', 1], ['A', 2], ['A', 3], ['B', 1], ['B', 2], ['B', 3]];

describe('bomb generation', () => {
  test.each(combos)('CLASSIC-00 team %s round %s snapshot', (team, round) => {
    const rules = generateRules('CLASSIC-00');
    expect(generateBomb('CLASSIC-00', team, round, 1, rules, moduleSet('CLASSIC-00', round))).toMatchSnapshot();
  });

  test('deterministic and attempt-sensitive', () => {
    const a = setupRound('FROST-27', 'A', 2, 1);
    const b = setupRound('FROST-27', 'A', 2, 1);
    const c = setupRound('FROST-27', 'A', 2, 2);
    expect(a.bomb).toEqual(b.bomb);
    expect(a.bomb).not.toEqual(c.bomb);
  });

  test('module sets', () => {
    for (const code of testCodes(50, 'mods')) {
      const r1 = moduleSet(code, 1), r2 = moduleSet(code, 2), r3 = moduleSet(code, 3);
      expect(r1).toHaveLength(3); expect(r1.slice(0, 2)).toEqual(['wires', 'keypad']);
      expect(r2).toHaveLength(4); expect(r2[0]).toBe('wires');
      expect(r3).toEqual(['wires', 'keypad', 'pulse', 'gyro', 'toollock']);
    }
  });

  test('twists', () => {
    expect(twistsFor('CLASSIC-00')).toEqual({ 1: null, 2: 'COUNT_FROM_RIGHT', 3: 'SWAP_LIGHTS' });
    for (const code of testCodes(100, 'tw')) {
      const t = twistsFor(code);
      expect(t[1]).toBeNull();
      expect(t[2]).not.toBe(t[3]);
      if (!moduleSet(code, 2).includes('keypad')) expect(t[2]).not.toBe('REVERSE_KEYPAD');
    }
  });

  test('invariants over 200 codes x 6 bombs', () => {
    const serialRe = new RegExp(`^[${SERIAL_CHARS}]{5}[0-9]$`);
    for (const code of testCodes(200, 'inv')) {
      for (const [team, round] of combos) {
        const { bomb, answers, rules, twist } = setupRound(code, team, round, 1);
        if (bomb.wires) expect(new Set(bomb.wires).size).toBeGreaterThan(1);
        const { left, right } = bomb.edgework.batteries;
        expect(left + right).toBeGreaterThanOrEqual(0); expect(left + right).toBeLessThanOrEqual(4);
        expect(left).toBeLessThanOrEqual(3); expect(right).toBeLessThanOrEqual(3);
        expect(bomb.edgework.serial).toMatch(serialRe);
        expect(bomb.slots[4]).toBe('timer');
        if (bomb.pulse) expect([2, 5]).toContain(bomb.slots.indexOf('pulse'));
        expect(bomb.slots.filter((s) => s !== 'blank' && s !== 'timer').sort()).toEqual([...bomb.modules].sort());
        // exactly one correct answer per module
        if (bomb.wires) {
          expect(answers.wires).toBeGreaterThanOrEqual(1);
          expect(answers.wires).toBeLessThanOrEqual(bomb.wires.length);
        }
        if (bomb.keypad) expect([...answers.keypad!].sort()).toEqual([...bomb.keypad].sort());
        if (bomb.pulse) {
          expect(answers.pulse! % 5).toBe(0);
          expect(answers.pulse!).toBeGreaterThanOrEqual(310); expect(answers.pulse!).toBeLessThanOrEqual(435);
        }
        if (bomb.gyro) expect(answers.gyro!.length).toBeGreaterThan(0);
        if (bomb.toollock) expect(answers.toollock).toBeTruthy();
        expect(computeAnswers(bomb, rules, twist)).toEqual(answers);
        void effectiveEdgework;
      }
    }
  });

  test('pulse sequences are never monochrome', () => {
    expect(ALL_PULSE_SEQS).toHaveLength(24);
    expect(ALL_PULSE_SEQS.every((s) => !(s[0] === s[1] && s[1] === s[2]))).toBe(true);
  });
});
