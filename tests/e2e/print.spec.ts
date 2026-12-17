// SPEC 26.3 #6: the print pages produce the right number of PDF pages.
import { expect, test, type Page } from '@playwright/test';

/** Count page objects in a PDF: `/Type /Page` but not `/Type /Pages`. */
function pdfPageCount(pdf: Buffer): number {
  return (pdf.toString('latin1').match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length;
}

async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => document.body.dataset.ready === '1');
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => (i.complete ? null : i.decode())));
  });
  expect(await page.evaluate(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
  await page.emulateMedia({ media: 'print' });
  // No page's content may overflow its sheet (an overflowing page would be clipped).
  const overflow = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.page')]
      .filter((p) => p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)
      .map((p) => `${p.dataset.page}: ${p.scrollWidth}x${p.scrollHeight} in ${p.clientWidth}x${p.clientHeight}`));
  expect(overflow).toEqual([]);
}

const pdf = (page: Page) => page.pdf({ preferCSSPageSize: true, printBackground: true });

test('manual.html has 6 pages and the CLASSIC-00 wire rules', async ({ page }) => {
  await open(page, '/manual.html?code=CLASSIC-00');
  expect(await page.locator('section.page').count()).toBe(6);
  const text = (await page.locator('#pages').innerText()).replace(/\s+/g, ' ');
  for (const s of [
    "If there is at least one yellow wire and the serial number's last digit is even, cut the first yellow wire.",
    'Otherwise, if the first and last wires are the same colour, cut the middle wire.',
    'Otherwise, cut the first wire.',
    'If there are exactly two black wires, cut the second black wire.',
    'Otherwise, if the bomb has 2 or more batteries and there are no white wires, cut the third wire.',
    'Otherwise, cut the last wire that is not red.',
    'If the serial number contains a vowel (A, E or U) and the last wire is blue, cut the fourth wire.',
    'Otherwise, if there are more yellow wires than blue wires, cut the first yellow wire.',
    'Otherwise, cut the second wire.',
    'Round 1: no twist.',
    'Round 2: Wires: count positions from the RIGHT.',
    'Reader · Page 1 of 6',
    'Toolkeeper · Page 6 of 6',
    'Game code CLASSIC-00 · Check word',
    'Rolling off the dish is a strike.',
  ]) expect(text).toContain(s);
  expect(pdfPageCount(await pdf(page))).toBe(6);
});

test('print.html has 4 pages', async ({ page }) => {
  await open(page, '/print.html?code=CLASSIC-00');
  expect(await page.locator('section.page').count()).toBe(4);
  expect(pdfPageCount(await pdf(page))).toBe(4);
});

test('a generated code renders 6 manual pages and an invalid code falls back to CLASSIC-00', async ({ page }) => {
  await open(page, '/manual.html?code=frost27');
  await expect(page.locator('.pf').first()).toContainText('Game code FROST-27');
  expect(pdfPageCount(await pdf(page))).toBe(6);
  await page.emulateMedia({ media: 'screen' });
  await page.goto('/manual.html?code=nope');
  await expect(page.locator('.howto .warn')).toContainText('CLASSIC-00');
  await expect(page.locator('.pf').first()).toContainText('Game code CLASSIC-00');
});
