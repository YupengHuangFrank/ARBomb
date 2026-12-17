// SPEC 26.3 #1–#3 (sim mode), plus real pointer input through the tap layer.
import { expect, test } from '@playwright/test';
import { arm, state, waitPhase } from './helpers';

const Q = 'sim=1&test=1&code=CLASSIC-00&team=A&round=1';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { sessionStorage.clear(); localStorage.clear(); });
});

test('1 sim defuse', async ({ page }) => {
  await arm(page, Q);
  await waitPhase(page, ['ready']);
  await page.evaluate(() => (window as any).__game.start());
  await waitPhase(page, ['playing']);
  await page.evaluate(() => {
    const g = (window as any).__game;
    const a = g.answers();
    if (a.wires) g.act('wires', { t: 'cutWire', pos: a.wires });
    if (a.keypad) for (const k of a.keypad) g.act('keypad', { t: 'pressKey', glyph: k });
    if (a.pulse) { g.act('pulse', { t: 'dialSet', value: a.pulse }); g.act('pulse', { t: 'send' }); }
    if (a.gyro) { g.act('gyro', { t: 'gyroStart' }); for (const s of a.gyro) g.act('gyro', { t: 'gyroHold', ring: s.ring }); }
    if (a.toollock) g.act('toollock', { t: 'presentTool', tool: a.toollock });
  });
  const s = await state(page);
  expect(s.result).toBe('defused');
  expect(s.score).toBe(Math.floor(s.remainingMs / 1000));
  await waitPhase(page, ['end']);
  await expect(page.locator('.end-title')).toHaveText('Bomb defused');
});

test('2 sim explode on third strike', async ({ page }) => {
  await arm(page, Q);
  await waitPhase(page, ['ready']);
  await page.evaluate(() => {
    const g = (window as any).__game;
    g.start();
    const a = g.answers();
    const wrongWire = [1, 2, 3, 4, 5].filter((p) => p !== a.wires);
    g.act('wires', { t: 'cutWire', pos: wrongWire[0] });
    g.act('wires', { t: 'cutWire', pos: wrongWire[1] });
    g.act('keypad', { t: 'pressKey', glyph: a.keypad[3] });
  });
  const s = await state(page);
  expect(s.result).toBe('exploded');
  expect(s.reasonText).toBe('Third strike');
  await waitPhase(page, ['end']);
  await expect(page.locator('.end-reason')).toHaveText('Third strike');
});

test('3 sim timeout', async ({ page }) => {
  await arm(page, Q);
  await waitPhase(page, ['ready']);
  await page.evaluate(() => { const g = (window as any).__game; g.start(); g.setTime(300000); });
  await waitPhase(page, ['exploded', 'end']);
  const s = await state(page);
  expect(s.result).toBe('exploded');
  expect(s.reasonText).toBe('Time ran out');
});

test('taps: focus a module, then tap a wire; lost plate ignores taps', async ({ page }) => {
  await arm(page, 'sim=1&test=1&code=CLASSIC-00&team=A&round=1');
  await waitPhase(page, ['ready']);
  await page.evaluate(() => (window as any).__game.start());
  // Project the wires module centre to screen via the page's own camera.
  const pt = await page.evaluate(() => (window as any).__game.debugScreenPoint('wires'));
  await page.mouse.click(pt.x, pt.y);
  expect((await state(page)).focused).toBe('wires');
  const wire = await page.evaluate(() => (window as any).__game.debugScreenPoint('wires', 'wire1'));
  await page.mouse.click(wire.x, wire.y);
  const s = await state(page);
  expect(s.strikes + (s.modules.wires.solved ? 1 : 0)).toBe(1); // wire 1 was cut: strike or solve
  await page.keyboard.press('l');
  await expect.poll(async () => (await state(page)).tracking.plate).toBe(false);
  await expect.poll(async () => (await state(page)).focused).toBeNull();
  await page.mouse.click(pt.x, pt.y);
  expect((await state(page)).focused).toBeNull();
});

test('next round, back to setup, arm again: one clean game with working taps', async ({ page }) => {
  await arm(page, Q);
  await waitPhase(page, ['ready']);
  await page.evaluate(() => { const g = (window as any).__game; g.start(); g.setTime(300000); });
  await waitPhase(page, ['end']);
  await page.click('[data-act="next"]');
  await waitPhase(page, ['ready']);
  let s = await state(page);
  expect([s.round, s.attempt, Object.keys(s.modules).length]).toEqual([2, 1, 4]);
  await page.evaluate(() => { const g = (window as any).__game; g.start(); g.setTime(300000); });
  await waitPhase(page, ['end']);
  await page.click('[data-act="setup"]');
  await page.click('#round button[data-v="3"]');
  await page.click('#arm');
  await waitPhase(page, ['ready']);
  s = await state(page);
  expect(s.round).toBe(3);
  expect(await page.evaluate(() => [document.querySelectorAll('.stage').length, document.querySelectorAll('.hud').length,
    document.querySelectorAll('canvas').length])).toEqual([1, 1, 1]);
  await page.evaluate(() => (window as any).__game.start());
  const pt = await page.evaluate(() => (window as any).__game.debugScreenPoint('wires'));
  await page.mouse.click(pt.x, pt.y);
  expect((await state(page)).focused).toBe('wires');
});

test('gyro START is idempotent: a second tap does not reset the bubble', async ({ page }) => {
  await arm(page, 'sim=1&test=1&code=CLASSIC-00&team=A&round=3');
  await waitPhase(page, ['ready']);
  await page.evaluate(() => { const g = (window as any).__game; g.start(); g.act('gyro', { t: 'gyroStart' }); });
  // Tilt right, then back to level, so the bubble moves a little and then rests.
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(500);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(500);
  await page.keyboard.up('ArrowLeft');
  await page.waitForTimeout(1500);
  expect(Math.hypot(...((await state(page)).gyro.p as [number, number]))).toBeGreaterThan(0.05);
  const before = (await state(page)).gyro.p as [number, number];
  await page.evaluate(() => (window as any).__game.act('gyro', { t: 'gyroStart' }));
  const after = (await state(page)).gyro.p as [number, number];
  expect(Math.hypot(after[0] - before[0], after[1] - before[1])).toBeLessThan(0.05);
  expect(Math.hypot(...after)).toBeGreaterThan(0.03);
});

test('reload resumes the round', async ({ page }) => {
  await arm(page, Q);
  await waitPhase(page, ['ready']);
  await page.evaluate(() => {
    const g = (window as any).__game; g.start();
    const a = g.answers();
    g.act('wires', { t: 'cutWire', pos: a.wires === 1 ? 2 : 1 });
  });
  await page.reload();
  await page.waitForFunction(() => (window as any).__game);
  await page.click('#arm');
  await waitPhase(page, ['playing']);
  expect((await state(page)).strikes).toBe(1);
});
