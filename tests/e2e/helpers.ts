import { expect, type Page } from '@playwright/test';

export async function arm(page: Page, query: string) {
  await page.goto(`/?${query}`);
  await page.waitForFunction(() => (window as any).__game);
  await page.click('#arm');
}

export const state = (page: Page) => page.evaluate(() => (window as any).__game.state());

export async function waitPhase(page: Page, phases: string[], timeout = 15_000) {
  await expect.poll(async () => (await state(page)).phase, { timeout }).toMatch(new RegExp(`^(${phases.join('|')})$`));
}
