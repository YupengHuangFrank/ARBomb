// SPEC 26.3 #5: the Fuse card is detected from the fake camera.
import { expect, test } from '@playwright/test';
import { arm, state } from './helpers';

test('5 tool card is detected', async ({ page }) => {
  await arm(page, 'test=1&debug=1&code=CLASSIC-00&team=A&round=1');
  await expect.poll(async () => (await state(page)).tracking?.cards?.Fuse, { timeout: 30_000 }).toBe(true);
});
