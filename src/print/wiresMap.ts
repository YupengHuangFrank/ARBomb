// Wires decision map (SPEC 25.2 page 1): one generated SVG column per wire count.
// Each column: CHECK 1 (yes -> action, no -> down), CHECK 2 (same), OTHERWISE.
// The SVG has no font-family of its own: it inherits the page font, so Chinese gets the CJK stack.
import { actionTextL, condJoinL, condTextL } from '../i18n/rules';
import type { Lang } from '../i18n/lang';
import type { WireCount, WireRule } from '../game/types';
import { esc } from './common';
import { S } from './strings';

const W = 232;

const CJK_RANGE = '\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f';
const CJK = new RegExp(`[${CJK_RANGE}]`);
/** One CJK character, a run of other non-space characters (NBSP keeps words together), or spaces. */
const TOKEN = new RegExp(`[${CJK_RANGE}]|[^ \\t\\n${CJK_RANGE}]+|[ \\t\\n]+`, 'g');
const NO_LINE_START = /^[，。、：；！？）」』,.;:!?)]/;

/** Approximate advance width of one character in em (used when no canvas is available). */
function charEm(ch: string): number {
  if (CJK.test(ch)) return 1;
  if (ch === ' ' || ch === '\u00a0') return 0.28;
  if (/[A-Z0-9]/.test(ch)) return 0.62;
  if (/[mw]/.test(ch)) return 0.8;
  if (/[iljft'.,:;()]/.test(ch)) return 0.3;
  return 0.52;
}

let ctx: CanvasRenderingContext2D | null | undefined;
/** Text width in em: measured with the page's own font when running in a browser, else estimated. */
function textEm(s: string, bold: boolean): number {
  if (ctx === undefined) {
    ctx = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  }
  if (ctx) {
    ctx.font = `${bold ? 700 : 400} 100px ${getComputedStyle(document.body).fontFamily}`;
    return ctx.measureText(s).width / 100;
  }
  return [...s].reduce((a, ch) => a + charEm(ch), 0) * (bold ? 1.08 : 1);
}

/**
 * Greedy line wrap by width (in em). Latin text breaks at spaces (not at NBSP); CJK text breaks
 * between any two characters, but never puts closing punctuation at the start of a line.
 */
export function wrapEm(text: string, maxEm: number, bold = false): string[] {
  const tokens = text.match(TOKEN) ?? [];
  const out: string[] = [];
  let line = '';
  for (const tok of tokens) {
    if (/^[ \t\n]+$/.test(tok)) { if (line) line += ' '; continue; }
    if (!line || textEm(line + tok, bold) <= maxEm || NO_LINE_START.test(tok)) { line += tok; continue; }
    out.push(line.trimEnd());
    line = tok;
  }
  if (line.trim()) out.push(line.trimEnd());
  return out;
}

/** "(A, E or U)" never splits across lines. */
const glue = (s: string) => s.replace(/\(A, E or U\)/g, '(A,\u00a0E\u00a0or\u00a0U)').replace(/（A、E 或 U）/g, '（A、E\u00a0或\u00a0U）');

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function textLines(lines: string[], x: number, y0: number, lh: number, attrs: string): string {
  return lines.map((l, i) => `<text x="${x}" y="${y0 + i * lh}" ${attrs}>${esc(l)}</text>`).join('');
}

const COND_FS = 12.5;   // condition text
const ACT_FS = 13;  // action text (bold)
const LBL_FS = 10.5;  // CHECK / OTHERWISE labels

export function wiresColumnSvg(n: WireCount, rule: WireRule, lang: Lang = 'en'): string {
  const id = `ah${n}`;
  const zh = lang !== 'en';
  const end = zh ? '。' : '.';
  const parts: string[] = [];
  let y = 0;

  // Header bar.
  parts.push(`<rect x="0" y="0" width="${W}" height="30" rx="5" fill="#111"/>`);
  parts.push(`<text x="${W / 2}" y="21" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${esc(S.nWiresCaps(n, lang))}</text>`);
  y = 30 + 14;

  const condEm = (W - 8 - 24) / COND_FS; // text width inside a check box, with a little slack
  const actEm = (W - 56 - 20) / ACT_FS;
  const otherEm = (W - 8 - 24) / ACT_FS;
  const condLH = COND_FS + 3.5, actLH = ACT_FS + 3.5;

  rule.checks.forEach((chk, i) => {
    // Check box: label + conditions joined by AND.
    const condText = chk.conds.map((c, j) => (j === 0 ? cap(condTextL(c, lang)) : condJoinL(lang) + condTextL(c, lang)))
      .join(zh ? '，' : ' ');
    const condLines = wrapEm(glue(condText), condEm);
    const boxH = 10 + LBL_FS + 6 + condLines.length * condLH + 2;
    parts.push(`<rect x="4" y="${y}" width="${W - 8}" height="${boxH}" rx="7" fill="#fff" stroke="#111" stroke-width="1.6"/>`);
    parts.push(`<text x="14" y="${y + 8 + LBL_FS}" font-size="${LBL_FS}" font-weight="700" letter-spacing="${zh ? 0 : 0.5}" fill="#444">${esc(S.checkLabel(i + 1, lang))}</text>`);
    parts.push(textLines(condLines, 14, y + 10 + LBL_FS + 4 + COND_FS, condLH, `font-size="${COND_FS}" fill="#111"`));
    const checkBottom = y + boxH;

    // YES arrow down-right to the action box.
    const actLines = wrapEm(cap(actionTextL(chk.action, n, lang)) + end, actEm, true);
    const actTop = checkBottom + 20;
    const actH = 10 + actLines.length * actLH;
    const yesX = 140;
    parts.push(`<line x1="${yesX}" y1="${checkBottom}" x2="${yesX}" y2="${actTop - 2}" stroke="#111" stroke-width="1.6" marker-end="url(#${id})"/>`);
    parts.push(`<text x="${yesX + 7}" y="${checkBottom + 14}" font-size="11.5" font-weight="700" fill="#111">${esc(S.yes[lang])}</text>`);
    parts.push(`<rect x="52" y="${actTop}" width="${W - 56}" height="${actH}" rx="4" fill="#e9e9e9" stroke="#111" stroke-width="2.2"/>`);
    parts.push(textLines(actLines, 61, actTop + 4 + ACT_FS, actLH, `font-size="${ACT_FS}" font-weight="700" fill="#111"`));

    // NO line straight down on the left to the next box.
    const nextTop = actTop + actH + 16;
    parts.push(`<line x1="24" y1="${checkBottom}" x2="24" y2="${nextTop - 2}" stroke="#111" stroke-width="1.6" marker-end="url(#${id})"/>`);
    parts.push(`<text x="30" y="${checkBottom + 14}" font-size="11.5" font-weight="700" fill="#111">${esc(S.no[lang])}</text>`);
    y = nextTop;
  });

  // Otherwise box.
  const otherLines = wrapEm(cap(actionTextL(rule.otherwise, n, lang)) + end, otherEm, true);
  const oH = 10 + LBL_FS + 6 + otherLines.length * actLH + 2;
  parts.push(`<rect x="4" y="${y}" width="${W - 8}" height="${oH}" rx="7" fill="#e9e9e9" stroke="#111" stroke-width="2.2"/>`);
  parts.push(`<text x="14" y="${y + 8 + LBL_FS}" font-size="${LBL_FS}" font-weight="700" letter-spacing="${zh ? 0 : 0.5}" fill="#444">${esc(S.otherwiseCaps[lang])}</text>`);
  parts.push(textLines(otherLines, 14, y + 10 + LBL_FS + 4 + ACT_FS, actLH, `font-size="${ACT_FS}" font-weight="700" fill="#111"`));
  y += oH + 2;

  const defs = `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#111"/></marker></defs>`;
  return `<svg class="wires-col" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${y}" width="${W}" height="${y}" role="img" aria-label="${esc(S.nWires(n, lang))}">${defs}${parts.join('')}</svg>`;
}
