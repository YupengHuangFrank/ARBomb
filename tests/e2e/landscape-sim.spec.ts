// Landscape play in sim mode: a short, wide phone screen, and rotating the phone mid-round.
import { expect, test, type Page } from '@playwright/test';
import { arm, state, waitPhase } from './helpers';

const Q = 'sim=1&test=1&code=CLASSIC-00&team=A&round=1';
const LANDSCAPE = { width: 844, height: 390 };
const PORTRAIT = { width: 390, height: 844 };

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { sessionStorage.clear(); localStorage.clear(); });
});

/** The element is shown and lies fully inside the viewport. */
async function expectOnScreen(page: Page, selector: string) {
  const box = await page.locator(selector).first().boundingBox();
  const vp = page.viewportSize()!;
  expect(box, selector).not.toBeNull();
  expect(box!.x, `${selector} left`).toBeGreaterThanOrEqual(0);
  expect(box!.y, `${selector} top`).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width, `${selector} right`).toBeLessThanOrEqual(vp.width + 0.5);
  expect(box!.y + box!.height, `${selector} bottom`).toBeLessThanOrEqual(vp.height + 0.5);
}

/** Canvas and camera follow the window size (taps use the current size). */
async function expectFitted(page: Page) {
  const vp = page.viewportSize()!;
  await expect.poll(() => page.evaluate(() => {
    const c = document.querySelector('.stage canvas') as HTMLCanvasElement;
    const r = c.getBoundingClientRect();
    return [Math.round(r.width), Math.round(r.height)];
  })).toEqual([vp.width, vp.height]);
}

/** Focus a module with a real pointer tap, then tap one of its elements; returns strikes + solved. */
async function tapModuleThenElement(page: Page, module: string, element: string) {
  const pt = await page.evaluate((m) => (window as any).__game.debugScreenPoint(m), module);
  const vp = page.viewportSize()!;
  expect(pt.x).toBeGreaterThan(0); expect(pt.x).toBeLessThan(vp.width);
  expect(pt.y).toBeGreaterThan(0); expect(pt.y).toBeLessThan(vp.height);
  await page.mouse.click(pt.x, pt.y);
  await expect.poll(async () => (await state(page)).focused).toBe(module);
  const el = await page.evaluate(([m, id]) => (window as any).__game.debugScreenPoint(m, id), [module, element]);
  await page.mouse.click(el.x, el.y);
}

function defuseAll(page: Page) {
  return page.evaluate(() => {
    const g = (window as any).__game;
    const a = g.answers();
    const s = g.state();
    if (a.wires && !s.modules.wires?.solved) g.act('wires', { t: 'cutWire', pos: a.wires });
    if (a.keypad && !s.modules.keypad?.solved) for (const k of a.keypad) g.act('keypad', { t: 'pressKey', glyph: k });
    if (a.pulse) { g.act('pulse', { t: 'dialSet', value: a.pulse }); g.act('pulse', { t: 'send' }); }
    if (a.gyro) { g.act('gyro', { t: 'gyroStart' }); for (const st of a.gyro) g.act('gyro', { t: 'gyroHold', ring: st.ring }); }
    if (a.toollock) g.act('toollock', { t: 'presentTool', tool: a.toollock });
  });
}

test('landscape: no rotate overlay, HUD fits, taps work, defuse', async ({ page }) => {
  await page.setViewportSize(LANDSCAPE);
  await arm(page, Q);
  await waitPhase(page, ['ready']);
  await expect(page.locator('.landscape-overlay')).toHaveCount(0);
  await expectFitted(page);
  await expectOnScreen(page, '.ready-panel .big-btn');
  await expectOnScreen(page, '.hud-top');
  await expectOnScreen(page, '.hud-bottom');
  await page.click('.ready-panel .big-btn');
  await waitPhase(page, ['playing']);
  await expectOnScreen(page, '.hud-abort');
  await expectOnScreen(page, '.hud-mute');

  await tapModuleThenElement(page, 'wires', 'wire1');
  let s = await state(page);
  expect(s.strikes + (s.modules.wires.solved ? 1 : 0)).toBe(1); // wire 1 was cut: strike or solve
  expect(s.phase).toBe('playing');

  await defuseAll(page);
  s = await state(page);
  expect(s.result).toBe('defused');
  await waitPhase(page, ['end']);
  await expect(page.locator('.end-title')).toBeVisible();
  // The whole end card, buttons included, fits a 390 px tall screen.
  await expectOnScreen(page, '.end-card');
  await expectOnScreen(page, '.end-buttons .btn.ghost');
});

test('landscape: scanning hint fits, and gyro physics runs', async ({ page }) => {
  await page.setViewportSize(LANDSCAPE);
  await arm(page, 'sim=1&test=1&code=CLASSIC-00&team=A&round=3');
  await waitPhase(page, ['ready']);
  // Lose the plate in ready: the scanning hint comes back and must fit the short screen.
  await page.keyboard.press('l');
  await waitPhase(page, ['scanning']);
  await expectOnScreen(page, '.scan-hint .frame');
  await expectOnScreen(page, '.scan-hint p');
  await page.keyboard.press('l');
  await waitPhase(page, ['ready']);
  await page.evaluate(() => { const g = (window as any).__game; g.start(); g.act('gyro', { t: 'gyroStart' }); });
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(700);
  await page.keyboard.up('ArrowRight');
  await expect.poll(async () => Math.hypot(...((await state(page)).gyro.p as [number, number]))).toBeGreaterThan(0.05);
});

test('rotating mid-round (portrait → landscape → portrait) keeps the game playable', async ({ page }) => {
  await page.setViewportSize(PORTRAIT);
  await arm(page, Q);
  await waitPhase(page, ['ready']);
  await page.click('.ready-panel .big-btn');
  await waitPhase(page, ['playing']);
  const startRemaining = (await state(page)).remainingMs;

  // Rotate to landscape: canvas and camera refit, taps land on the right element.
  await page.setViewportSize(LANDSCAPE);
  await expectFitted(page);
  await tapModuleThenElement(page, 'wires', 'wire1');
  let s = await state(page);
  expect(s.strikes + (s.modules.wires.solved ? 1 : 0)).toBe(1);
  expect(s.phase).toBe('playing');
  await expect(page.locator('.landscape-overlay')).toHaveCount(0);
  await expectOnScreen(page, '.hud-abort');

  // And back to portrait: still playable.
  await page.setViewportSize(PORTRAIT);
  await expectFitted(page);
  const strikes = s.strikes;
  const wrongKey = await page.evaluate(() => (window as any).__game.answers().keypad[1]);
  await tapModuleThenElement(page, 'keypad', `key:${wrongKey}`);
  s = await state(page);
  expect(s.strikes).toBe(strikes + 1); // the tap hit that key (out of order: a strike)
  expect(s.phase).toBe('playing');
  expect(s.remainingMs).toBeLessThan(startRemaining); // the clock kept running throughout

  await defuseAll(page);
  expect((await state(page)).result).toBe('defused');
  await waitPhase(page, ['end']);
  await expectOnScreen(page, '.end-buttons .btn.ghost');
});
