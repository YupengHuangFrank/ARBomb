// Landscape play with real MindAR tracking (Chrome's fake camera showing plate A, a fixed 640x480 feed).
import { expect, test, type Page } from '@playwright/test';
import { arm, state, waitPhase } from './helpers';

const Q = 'test=1&code=CLASSIC-00&team=A&round=1';

test.beforeEach(async ({ page }) => {
  page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text()); });
  await page.goto('/');
  await page.evaluate(() => { sessionStorage.clear(); localStorage.clear(); });
});

/** Where a module's centre lands in the camera image (video pixels), through the 3D camera and the video's CSS box. */
const videoPoint = (page: Page, module: string) => page.evaluate((m) => {
  const p = (window as any).__game.debugScreenPoint(m);
  const v = document.querySelector('.stage video') as HTMLVideoElement;
  const r = v.getBoundingClientRect();
  return { x: ((p.x - r.left) / r.width) * v.videoWidth, y: ((p.y - r.top) / r.height) * v.videoHeight };
}, module);

/** Canvas and camera match the window, and the video covers it. */
async function expectFitted(page: Page) {
  const vp = page.viewportSize()!;
  await expect.poll(() => page.evaluate(() => {
    const c = document.querySelector('.stage canvas') as HTMLCanvasElement;
    const v = document.querySelector('.stage video') as HTMLVideoElement;
    const cr = c.getBoundingClientRect(), vr = v.getBoundingClientRect();
    return {
      canvas: [Math.round(cr.width), Math.round(cr.height)],
      covers: vr.left <= 0.5 && vr.top <= 0.5 && vr.right >= innerWidth - 0.5 && vr.bottom >= innerHeight - 0.5,
    };
  })).toEqual({ canvas: [vp.width, vp.height], covers: true });
}

/** Tap (real pointer) the on-screen module nearest the centre; expect it to get focus. */
async function tapAModule(page: Page) {
  const target = await page.evaluate(() => {
    const g = (window as any).__game;
    let best: { m: string; x: number; y: number } | null = null;
    let bestD = Infinity;
    for (const m of Object.keys(g.state().modules)) {
      const p = g.debugScreenPoint(m);
      if (!p || p.x < 60 || p.x > innerWidth - 60 || p.y < 60 || p.y > innerHeight - 60) continue;
      const d = Math.hypot(p.x - innerWidth / 2, p.y - innerHeight / 2);
      if (d < bestD) { bestD = d; best = { m, x: p.x, y: p.y }; }
    }
    return best;
  });
  expect(target).not.toBeNull();
  await page.mouse.click(target!.x, target!.y);
  await expect.poll(async () => (await state(page)).focused).toBe(target!.m);
}

test('landscape: plate is tracked, no rotate overlay, taps focus a module', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await arm(page, Q);
  await waitPhase(page, ['ready'], 30_000);
  await expect(page.locator('.landscape-overlay')).toHaveCount(0);
  await expectFitted(page);
  await page.click('.ready-panel .big-btn');
  await waitPhase(page, ['playing']);
  await tapAModule(page);
});

test('rotating mid-round refits camera and video: the bomb stays on the plate and taps still work', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 1000 });
  await arm(page, Q);
  await waitPhase(page, ['ready'], 30_000);
  await page.click('.ready-panel .big-btn');
  await waitPhase(page, ['playing']);
  await page.waitForTimeout(500);
  const before = await videoPoint(page, 'wires');

  await page.setViewportSize({ width: 844, height: 390 });
  await expectFitted(page);
  await expect.poll(async () => (await state(page)).tracking.plate, { timeout: 15_000 }).toBe(true);
  await page.waitForTimeout(1000);
  // Same spot of the camera image before and after: the 3D camera matches how the video is laid out.
  const after = await videoPoint(page, 'wires');
  expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(10);
  await tapAModule(page);

  await page.setViewportSize({ width: 900, height: 1000 });
  await expectFitted(page);
  await page.waitForTimeout(1000);
  const back = await videoPoint(page, 'wires');
  expect(Math.hypot(back.x - before.x, back.y - before.y)).toBeLessThan(10);
  expect((await state(page)).phase).toBe('playing');
});

// A phone rotates its camera stream with the screen: the frames flip between 640x480 and 480x640, a moment after
// the window does. Simulate that by routing the fake camera through a canvas that draws it turned by ±90°.
async function rotatableCamera(page: Page, rot: number) {
  await page.addInitScript((initial) => {
    const w = window as any;
    w.__camRot = initial;
    const md = navigator.mediaDevices;
    const orig = md.getUserMedia.bind(md);
    md.getUserMedia = async (c?: MediaStreamConstraints) => {
      const src = await orig(c);
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.srcObject = src;
      await v.play();
      const cv = document.createElement('canvas');
      const ctx = cv.getContext('2d')!;
      const draw = () => {
        const r = w.__camRot as number;
        const [cw, ch] = r ? [480, 640] : [640, 480];
        if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
        ctx.save();
        if (r === 90) { ctx.translate(cw, 0); ctx.rotate(Math.PI / 2); }
        if (r === -90) { ctx.translate(0, ch); ctx.rotate(-Math.PI / 2); }
        ctx.drawImage(v, 0, 0, 640, 480);
        ctx.restore();
      };
      draw();
      const timer = setInterval(draw, 1000 / 30);
      const out = cv.captureStream(30);
      const track = out.getVideoTracks()[0];
      const stop = track.stop.bind(track);
      track.stop = () => { clearInterval(timer); src.getTracks().forEach((t) => t.stop()); stop(); };
      return out;
    };
  }, rot);
}

/** Map a point of a frame turned by `rot` back to the unturned landscape frame. */
const unturn = (p: { x: number; y: number }, rot: number) =>
  rot === 90 ? { x: p.y, y: 480 - p.x } : rot === -90 ? { x: 640 - p.y, y: p.x } : p;

async function rotate(page: Page, viewport: { width: number; height: number }, rot: number) {
  await page.setViewportSize(viewport);
  await page.waitForTimeout(300); // the stream flips after the window
  await page.evaluate((r) => { (window as any).__camRot = r; }, rot);
  await expect.poll(() => page.evaluate(() => {
    const v = document.querySelector('.stage video') as HTMLVideoElement;
    return [v.videoWidth, v.videoHeight];
  })).toEqual(rot ? [480, 640] : [640, 480]);
  await expectFitted(page);
  await expect.poll(async () => (await state(page)).tracking.plate, { timeout: 15_000 }).toBe(true);
  await page.waitForTimeout(1500); // let the pose settle (MindAR re-detects after the flip)
}

const LAND = { width: 844, height: 390 };
const PORT = { width: 390, height: 844 };

for (const dir of [90, -90]) {
  test(`phone-style rotation with a turning camera stream (${dir > 0 ? 'clockwise' : 'counter-clockwise'})`, async ({ page }) => {
    await rotatableCamera(page, 0);
    await page.setViewportSize(LAND);
    await arm(page, Q);
    await waitPhase(page, ['ready'], 30_000);
    await page.click('.ready-panel .big-btn');
    await waitPhase(page, ['playing']);
    await page.waitForTimeout(800);
    const ref = await videoPoint(page, 'wires'); // landscape frame coordinates

    await rotate(page, PORT, dir);
    const inPortrait = unturn(await videoPoint(page, 'wires'), dir);
    expect(Math.hypot(inPortrait.x - ref.x, inPortrait.y - ref.y), JSON.stringify({ ref, inPortrait })).toBeLessThan(12);
    await tapAModule(page);

    await rotate(page, LAND, 0);
    const again = await videoPoint(page, 'wires');
    expect(Math.hypot(again.x - ref.x, again.y - ref.y), JSON.stringify({ ref, again })).toBeLessThan(12);
    expect((await state(page)).phase).toBe('playing');
  });
}

test('phone-style: armed in portrait (turned stream), then rotated to landscape', async ({ page }) => {
  await rotatableCamera(page, 90);
  await page.setViewportSize(PORT);
  await arm(page, Q);
  await waitPhase(page, ['ready'], 30_000);
  await page.click('.ready-panel .big-btn');
  await waitPhase(page, ['playing']);
  await page.waitForTimeout(800);
  const ref = unturn(await videoPoint(page, 'wires'), 90);
  await rotate(page, LAND, 0);
  const inLandscape = await videoPoint(page, 'wires');
  expect(Math.hypot(inLandscape.x - ref.x, inLandscape.y - ref.y), JSON.stringify({ ref, inLandscape })).toBeLessThan(12);
  await tapAModule(page);
});
