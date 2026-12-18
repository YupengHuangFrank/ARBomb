// SPEC 26.3 #6: the print pages produce the right number of PDF pages, in every language,
// nothing overflows its sheet, and the manual reads well on a phone.
import { expect, test, type Page } from '@playwright/test';

const LANGS = ['en', 'zh-Hans', 'zh-Hant'] as const;

/** Count page objects in a PDF: `/Type /Page` but not `/Type /Pages`. */
function pdfPageCount(pdf: Buffer): number {
  return (pdf.toString('latin1').match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length;
}

/** In print media: no page's content may overflow its sheet, and no wires-map text may leave its box. */
async function expectNoOverflow(page: Page) {
  await page.emulateMedia({ media: 'print' });
  const overflow = await page.evaluate(() => [
    ...[...document.querySelectorAll<HTMLElement>('.page')]
      .filter((p) => p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)
      .map((p) => `${p.dataset.page}: ${p.scrollWidth}x${p.scrollHeight} in ${p.clientWidth}x${p.clientHeight}`),
    ...[...document.querySelectorAll<SVGTextElement>('svg.wires-col text')]
      .filter((t) => { const b = t.getBBox(); return b.x + b.width > 228.5; })
      .map((t) => `wires map text too wide: ${t.textContent}`),
  ]);
  expect(overflow).toEqual([]);
}

async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => document.body.dataset.ready === '1');
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => (i.complete ? null : i.decode())));
  });
  expect(await page.evaluate(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
  await expectNoOverflow(page);
}

const pdf = (page: Page) => page.pdf({ preferCSSPageSize: true, printBackground: true });
const pagesText = async (page: Page) => (await page.locator('#pages').innerText()).replace(/\s+/g, ' ');

test('manual.html has 6 pages and the CLASSIC-00 wire rules', async ({ page }) => {
  await open(page, '/manual.html?code=CLASSIC-00&lang=en');
  expect(await page.locator('section.page').count()).toBe(6);
  const text = await pagesText(page);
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
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('en');
  expect(pdfPageCount(await pdf(page))).toBe(6);
});

test('manual.html in Simplified and Traditional Chinese', async ({ page }) => {
  const expected = {
    'zh-Hans': [
      '朗读员 · 第 1 页，共 6 页', '工具管理员 · 第 6 页，共 6 页', '游戏代码 CLASSIC-00 · 校验词',
      '如果至少有一根黄色导线，且序列号的最后一位数字是偶数，就剪断第一根黄色导线。',
      '否则，剪断最后一根不是红色的导线。', '第 2 回合：导线：从右边开始数位置。', '保险丝（FUSE）',
      '气泡滚出盘子算一次失误。', '然后按发送按钮。',
    ],
    'zh-Hant': [
      '朗讀員 · 第 1 頁，共 6 頁', '工具管理員 · 第 6 頁，共 6 頁', '遊戲代碼 CLASSIC-00 · 校驗詞',
      '如果至少有一條黃色導線，且序列號的最後一位數字是偶數，就剪斷第一條黃色導線。',
      '否則，剪斷最後一條不是紅色的導線。', '第 2 回合：導線：從右邊開始數位置。', '保險絲（FUSE）',
      '氣泡滾出盤子算一次失誤。', '然後按送出按鈕。',
    ],
  } as const;
  for (const lang of ['zh-Hans', 'zh-Hant'] as const) {
    await page.emulateMedia({ media: 'screen' });
    await open(page, `/manual.html?code=CLASSIC-00&lang=${lang}`);
    expect(await page.evaluate(() => document.documentElement.lang)).toBe(lang);
    expect(await page.locator('section.page').count()).toBe(6);
    const text = await pagesText(page);
    for (const s of expected[lang]) expect(text, lang).toContain(s);
    expect(text).not.toContain('Otherwise');
    expect(pdfPageCount(await pdf(page))).toBe(6);
  }
});

test('print.html has 4 pages in every language', async ({ page }) => {
  const title = { en: 'Score sheet', 'zh-Hans': '计分表', 'zh-Hant': '計分表' };
  for (const lang of LANGS) {
    await page.emulateMedia({ media: 'screen' });
    await open(page, `/print.html?code=CLASSIC-00&lang=${lang}`);
    expect(await page.locator('section.page').count()).toBe(4);
    await expect(page.locator('.score h1')).toContainText(title[lang]);
    expect(pdfPageCount(await pdf(page))).toBe(4);
  }
});

test('generated codes render 6 manual pages; an invalid code falls back to CLASSIC-00', async ({ page }) => {
  for (const [code, lang] of [['frost27', 'en'], ['EMBER-61', 'zh-Hans'], ['GLACIER-86', 'zh-Hant']] as const) {
    await page.emulateMedia({ media: 'screen' });
    await open(page, `/manual.html?code=${code}&lang=${lang}`);
    if (lang === 'en') await expect(page.locator('.pf').first()).toContainText('Game code FROST-27');
    expect(pdfPageCount(await pdf(page))).toBe(6);
  }
  await page.emulateMedia({ media: 'screen' });
  await page.goto('/manual.html?code=nope&lang=en');
  await expect(page.locator('.howto .warn')).toContainText('CLASSIC-00');
  await expect(page.locator('.pf').first()).toContainText('Game code CLASSIC-00');
});

test('the longest possible rule text still fits every page, in every language', async ({ page }) => {
  for (const lang of LANGS) {
    await page.emulateMedia({ media: 'screen' });
    await page.goto(`/manual.html?code=CLASSIC-00&lang=${lang}`);
    await page.waitForFunction(() => document.body.dataset.ready === '1');
    await page.evaluate(async (l) => {
      const { buildManual } = await import('/src/print/manual.ts');
      const { WORST_RULES, WORST_TWISTS } = await import('/src/print/worstCase.ts');
      document.getElementById('pages')!.innerHTML = buildManual('WORST-00', 'WORD', l, { rules: WORST_RULES, twists: WORST_TWISTS });
      await document.fonts.ready;
    }, lang);
    await expectNoOverflow(page);
  }
});

test('the language switcher keeps the game code', async ({ page }) => {
  await page.goto('/manual.html?code=FROST-27&lang=en');
  await page.locator('.howto a[data-lang="zh-Hant"]').click();
  await page.waitForFunction(() => document.body.dataset.ready === '1');
  expect(new URL(page.url()).searchParams.get('code')).toBe('FROST-27');
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('zh-Hant');
  await expect(page.locator('.pf').first()).toContainText('遊戲代碼 FROST-27');
  // The choice is remembered for links without ?lang=.
  await page.goto('/print.html?code=FROST-27');
  await page.waitForFunction(() => document.body.dataset.ready === '1');
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('zh-Hant');
});

test('the manual reads well on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const lang of LANGS) {
    await page.emulateMedia({ media: 'screen' });
    await page.goto(`/manual.html?code=CLASSIC-00&lang=${lang}`);
    await page.waitForFunction(() => document.body.dataset.ready === '1');
    const r = await page.evaluate(() => {
      const sizes = [...document.querySelectorAll<HTMLElement>('.page p:not(.small), .page li, .wtext li')]
        .filter((e) => e.offsetParent !== null).map((e) => parseFloat(getComputedStyle(e).fontSize));
      const wide = [...document.querySelectorAll<HTMLElement>('.page *')]
        .filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1).map((e) => e.tagName + '.' + e.className);
      const toc = document.querySelector<HTMLElement>('.toc')!;
      return {
        minFont: Math.min(...sizes), scrollWidth: document.documentElement.scrollWidth,
        wide: wide.slice(0, 5), tocPos: getComputedStyle(toc).position, tocLinks: toc.querySelectorAll('a').length,
        map: document.querySelector('svg.wires-col')!.getBoundingClientRect().width,
      };
    });
    expect(r.minFont, lang).toBeGreaterThanOrEqual(lang === 'en' ? 17 : 18);
    expect(r.scrollWidth, lang).toBeLessThanOrEqual(390);
    expect(r.wide, lang).toEqual([]);
    expect(r.tocPos).toBe('sticky');
    expect(r.tocLinks).toBe(7);
    expect(r.map).toBeGreaterThan(330); // the wires map fills the screen width
    // Jumping to a section puts its heading below the sticky bar.
    await page.locator('.toc a[href="#sec-gyro"]').click();
    await page.waitForTimeout(200);
    const gap = await page.evaluate(() =>
      document.getElementById('sec-gyro')!.getBoundingClientRect().top - document.querySelector('.toc')!.getBoundingClientRect().bottom);
    expect(gap).toBeGreaterThanOrEqual(0);
  }
});
