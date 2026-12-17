import { describe, expect, test } from 'vitest';
import { formatClock, remainingMs } from '../../src/game/timer';
import { RoundEngine } from '../../src/game/engine';
import { setupRound } from '../../src/game/bomb';

describe('timer', () => {
  test('no strikes', () => {
    expect(remainingMs(1000, [], 1000)).toBe(300000);
    expect(remainingMs(1000, [], 61000)).toBe(240000);
  });
  test('strike rates 1.25 then 1.5', () => {
    // 60 s at 1.0, 40 s at 1.25 (=50), 20 s at 1.5 (=30) => 140 s used
    expect(remainingMs(0, [60000, 100000], 120000)).toBe(160000);
  });
  test('format rounds down', () => {
    expect(formatClock(300000)).toBe('5:00');
    expect(formatClock(59999)).toBe('0:59');
    expect(formatClock(-5)).toBe('0:00');
  });
  test('third strike explodes; time runs out', () => {
    const s = setupRound('CLASSIC-00', 'A', 1, 1);
    const e = new RoundEngine(s.bomb, s.answers);
    e.start(0);
    const wrong = [1, 2, 3, 4, 5].filter((p) => p <= s.bomb.wires!.length && p !== s.answers.wires);
    e.act({ t: 'cutWire', pos: wrong[0] }, 1000);
    e.act({ t: 'send' }, 2000);         // pulse may be absent: no-op then
    e.act({ t: 'presentTool', tool: s.answers.toollock === 'Fuse' ? 'Key' : 'Fuse' }, 2500);
    e.act({ t: 'pressKey', glyph: s.answers.keypad![3] }, 3000);
    e.act({ t: 'pressKey', glyph: s.answers.keypad![2] }, 4000);
    expect(e.phase).toBe('exploded');
    expect(e.reason).toBe('strikes');
    const f = new RoundEngine(s.bomb, s.answers);
    f.start(0);
    expect(f.tick(299999)).toEqual([]);
    f.tick(300000);
    expect(f.reason).toBe('time');
  });
  test('solve at exactly 0:00 explodes', () => {
    const s = setupRound('CLASSIC-00', 'A', 1, 1);
    const e = new RoundEngine(s.bomb, s.answers);
    e.start(0);
    e.act({ t: 'cutWire', pos: s.answers.wires! }, 300000);
    expect(e.phase).toBe('exploded');
  });
  test('defuse scores whole seconds', () => {
    const s = setupRound('CLASSIC-00', 'B', 3, 1);
    const e = new RoundEngine(s.bomb, s.answers);
    e.start(0); e.start(10); // idempotent
    const t = 100_500;
    e.act({ t: 'cutWire', pos: s.answers.wires! }, t);
    for (const g of s.answers.keypad!) e.act({ t: 'pressKey', glyph: g }, t);
    e.act({ t: 'dialSet', value: s.answers.pulse! }, t); e.act({ t: 'send' }, t);
    e.act({ t: 'gyroStart' }, t);
    for (const st of s.answers.gyro!) e.act({ t: 'gyroStepDone', ring: st.ring }, t);
    e.act({ t: 'presentTool', tool: s.answers.toollock! }, t);
    expect(e.phase).toBe('defused');
    expect(e.rec.finished!.score).toBe(199);
  });
});
