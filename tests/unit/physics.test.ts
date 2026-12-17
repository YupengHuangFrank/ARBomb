import { describe, expect, test } from 'vitest';
import { GyroSim, stepBubble, type BubbleState } from '../../src/game/gyro';
import { isTap, pickNearest } from '../../src/app/tap';
import { CardPresenter } from '../../src/app/cards';

describe('gyro physics', () => {
  test('constant tilt: terminal speed about 4*|tilt|', () => {
    let s: BubbleState = { p: [0, 0], v: [0, 0] };
    const tilt: [number, number] = [-Math.sin((10 * Math.PI) / 180), 0]; // +X side raised
    for (let i = 0; i < 100; i++) s = stepBubble(s, tilt, 0.02); // 2 s
    expect(s.v[0]).toBeGreaterThan(0.65); expect(s.v[0]).toBeLessThan(0.72);
    expect(s.v[1]).toBe(0);
  });
  test('rolls off the dish once, then grace', () => {
    const g = new GyroSim({ blue: [0.55, 0], yellow: [-0.3, 0.4], red: [-0.3, -0.4] });
    let offs = 0;
    for (let i = 0; i < 300; i++) if (g.update(1 / 30, [-0.5, 0], null).offDish) offs++;
    expect(offs).toBeGreaterThanOrEqual(2); // 10 s of strong tilt: strikes, with grace between them
    const g2 = new GyroSim({ blue: [0.55, 0], yellow: [-0.3, 0.4], red: [-0.3, -0.4] });
    let first = -1;
    for (let i = 0; i < 300 && first < 0; i++) if (g2.update(1 / 30, [-0.5, 0], null).offDish) first = i;
    expect(first).toBeGreaterThan(0);
  });
  test('hold in ring completes a step', () => {
    const g = new GyroSim({ blue: [0, 0], yellow: [0.5, 0], red: [-0.5, 0] });
    let done = false;
    for (let i = 0; i < 160 && !done; i++) done = g.update(1 / 30, [0, 0], { ring: 'blue', holdSec: 5 }).stepDone;
    expect(done).toBe(true);
  });
});

describe('tap targeting', () => {
  const pts = [{ id: 'a', x: 100, y: 100 }, { id: 'b', x: 130, y: 100 }];
  test('nearest within 48 px', () => {
    expect(pickNearest(pts, 112, 100)).toBe('a');
    expect(pickNearest(pts, 120, 104)).toBe('b');
    expect(pickNearest(pts, 300, 300)).toBeNull();
    expect(pickNearest(pts, 178, 100)).toBe('b');
    expect(pickNearest(pts, 179, 100)).toBeNull();
  });
  test('tap gesture filter', () => {
    expect(isTap(0, 599, 0, 11)).toBe(true);
    expect(isTap(0, 600, 0, 0)).toBe(false);
    expect(isTap(0, 100, 9, 9)).toBe(false);
  });
});

describe('tool card presenter', () => {
  test('1 s continuous, evaluated once, re-arms after 0.5 s away', () => {
    const p = new CardPresenter();
    let vis = true;
    const v = (t: string) => vis && t === 'Fuse';
    expect(p.update(0, v, true)).toEqual([]);
    expect(p.update(999, v, true)).toEqual([]);
    expect(p.update(1000, v, true)).toEqual(['Fuse']);
    expect(p.update(3000, v, true)).toEqual([]);
    vis = false; p.update(3100, v, true); p.update(3400, v, true);
    vis = true; expect(p.update(3500, v, true)).toEqual([]); expect(p.update(4600, v, true)).toEqual([]);
    vis = false; p.update(4700, v, true); p.update(5300, v, true);
    vis = true; p.update(5400, v, true); expect(p.update(6400, v, true)).toEqual(['Fuse']);
  });
  test('not armed: ignored', () => {
    const p = new CardPresenter();
    expect(p.update(0, () => true, false)).toEqual([]);
    expect(p.update(5000, () => true, false)).toEqual([]);
  });
});
