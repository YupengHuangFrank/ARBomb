// SPEC 26.3 #4: real MindAR tracking with Chrome's fake camera showing plate A.
import { expect, test } from '@playwright/test';
import { arm, state, waitPhase } from './helpers';

// Near-square portrait viewport: the 640x480 fake feed is cropped less, so the whole plate is on screen.
test.use({ viewport: { width: 900, height: 1000 } });

test('4 plate is tracked and the bomb becomes ready', async ({ page }) => {
  page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text()); });
  await arm(page, 'test=1&code=CLASSIC-00&team=A&round=1');
  await waitPhase(page, ['ready'], 30_000);
  // The camera feed is visible behind the canvas (not hidden under the stage background).
  const videoShown = await page.evaluate(() => {
    const v = document.querySelector('.stage video') as HTMLVideoElement | null;
    return !!v && v.videoWidth > 0 && getComputedStyle(v).display !== 'none';
  });
  expect(videoShown).toBe(true);
  // A real pointer tap on a module focuses it in AR mode (MindAR's CSS3D overlay must not eat taps).
  await page.click('.ready-panel .big-btn');
  await waitPhase(page, ['playing']);
  // The fake camera frames the plate tightly, so pick a module whose centre is on screen.
  const target = await page.evaluate(() => {
    const g = (window as any).__game;
    let best: { m: string; x: number; y: number } | null = null;
    let bestD = Infinity;
    for (const m of Object.keys(g.state().modules)) {
      const p = g.debugScreenPoint(m);
      if (!p || p.x < 5 || p.x > innerWidth - 5 || p.y < 80 || p.y > innerHeight - 80) continue;
      const d = Math.hypot(p.x - innerWidth / 2, p.y - innerHeight / 2);
      if (d < bestD) { bestD = d; best = { m, x: p.x, y: p.y }; }
    }
    return best;
  });
  expect(target).not.toBeNull();
  await page.mouse.click(target!.x, target!.y);
  await expect.poll(async () => (await state(page)).focused).toBe(target!.m);
});
