import { describe, expect, test } from 'vitest';
import { GyroSim, phoneTilt, stepBubble, type BubbleState, type Vec3 } from '../../src/game/gyro';
import { isTap, pickNearest } from '../../src/app/tap';
import { CardPresenter } from '../../src/app/cards';

const deg = (d: number) => (d * Math.PI) / 180;

describe('gyro physics', () => {
  test('constant tilt: the bubble settles at 2 * tilt, on the downhill side, and stops', () => {
    let s: BubbleState = { p: [0, 0], v: [0, 0] };
    const tilt: [number, number] = [Math.sin(deg(10)), 0]; // right side down by 10°
    for (let i = 0; i < 100; i++) s = stepBubble(s, tilt, 0.02); // 2 s
    expect(s.p[0]).toBeGreaterThan(0.33); expect(s.p[0]).toBeLessThan(0.36);
    expect(Math.abs(s.v[0])).toBeLessThan(0.01);
    expect(s.p[1]).toBe(0);
  });
  test('a ring at 0.55 needs about 16° of tilt', () => {
    let s: BubbleState = { p: [0, 0], v: [0, 0] };
    for (let i = 0; i < 150; i++) s = stepBubble(s, [Math.sin(deg(16)), 0], 0.02);
    expect(Math.abs(s.p[0] - 0.55)).toBeLessThan(0.02);
  });
  test('a steady 24° tilt never rolls off the dish', () => {
    const g = new GyroSim({ blue: [0.55, 0], yellow: [-0.3, 0.4], red: [-0.3, -0.4] });
    let offs = 0;
    for (let i = 0; i < 300; i++) if (g.update(1 / 30, [0, -Math.sin(deg(24))], null).offDish) offs++;
    expect(offs).toBe(0);
  });
  test('rolls off the dish past 30°, then grace', () => {
    const g = new GyroSim({ blue: [0.55, 0], yellow: [-0.3, 0.4], red: [-0.3, -0.4] });
    let offs = 0;
    for (let i = 0; i < 300; i++) if (g.update(1 / 30, [Math.sin(deg(40)), 0], null).offDish) offs++;
    expect(offs).toBeGreaterThanOrEqual(2); // 10 s of strong tilt: strikes, with grace between them
    const g2 = new GyroSim({ blue: [0.55, 0], yellow: [-0.3, 0.4], red: [-0.3, -0.4] });
    let first = -1;
    for (let i = 0; i < 300 && first < 0; i++) if (g2.update(1 / 30, [Math.sin(deg(40)), 0], null).offDish) first = i;
    expect(first).toBeGreaterThan(0);
  });
  test('hold in ring completes a step', () => {
    const g = new GyroSim({ blue: [0, 0], yellow: [0.5, 0], red: [-0.5, 0] });
    let done = false;
    for (let i = 0; i < 160 && !done; i++) done = g.update(1 / 30, [0, 0], { ring: 'blue', holdSec: 5 }).stepDone;
    expect(done).toBe(true);
  });
});

describe('phone tilt (SPEC 17)', () => {
  const X: Vec3 = [1, 0, 0], Y: Vec3 = [0, 1, 0];
  const near = (a: [number, number], b: [number, number]) => { expect(a[0]).toBeCloseTo(b[0], 3); expect(a[1]).toBeCloseTo(b[1], 3); };
  // Phone turned by angle b about its own x axis: gravity in the phone frame turns by −b.
  const rotX = (g: Vec3, b: number): Vec3 => [g[0], g[1] * Math.cos(b) + g[2] * Math.sin(b), -g[1] * Math.sin(b) + g[2] * Math.cos(b)];
  test('no change since START: level', () => near(phoneTilt([0, -0.7, -0.7], [0, -0.7, -0.7], X, Y), [0, 0]));
  test('flat phone, right edge down 10°: downhill is plate +x', () => {
    near(phoneTilt([0, 0, -1], [Math.sin(deg(10)), 0, -Math.cos(deg(10))], X, Y), [Math.sin(deg(10)), 0]);
  });
  test('plate turned 90° on screen: screen right is plate −y', () => {
    near(phoneTilt([0, 0, -1], [Math.sin(deg(10)), 0, -Math.cos(deg(10))], [0, 1, 0], [-1, 0, 0]), [0, -Math.sin(deg(10))]);
  });
  test('phone held at 45°, top edge tipped down 10°: downhill is screen up, full size', () => {
    const g0: Vec3 = [0, -Math.SQRT1_2, -Math.SQRT1_2];
    near(phoneTilt(g0, rotX(g0, -deg(10)), X, Y), [0, Math.sin(deg(10))]);
  });
  test('errors in the tracked plate tilt do not change the result', () => {
    const g0: Vec3 = [0, -Math.SQRT1_2, -Math.SQRT1_2], g = rotX(g0, -deg(10));
    const a = deg(8);
    near(phoneTilt(g0, g, [Math.cos(a), 0, Math.sin(a)], [0, Math.cos(a), -Math.sin(a)]), [0, Math.sin(deg(10))]);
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
