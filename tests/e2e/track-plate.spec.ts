// SPEC 26.3 #4: real MindAR tracking with Chrome's fake camera showing plate A.
import { test } from '@playwright/test';
import { arm, waitPhase } from './helpers';

test('4 plate is tracked and the bomb becomes ready', async ({ page }) => {
  page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text()); });
  await arm(page, 'test=1&code=CLASSIC-00&team=A&round=1');
  await waitPhase(page, ['ready'], 30_000);
});
