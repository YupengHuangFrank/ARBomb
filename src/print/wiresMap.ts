// Wires decision map (SPEC 25.2 page 1): one generated SVG column per wire count.
// Each column: CHECK 1 (yes -> action, no -> down), CHECK 2 (same), OTHERWISE.
import { actionText, condText } from '../game/modules/wires';
import type { WireCount, WireRule } from '../game/types';
import { esc } from './common';

const W = 232;
const FONT = "font-family=\"'Segoe UI', Arial, Helvetica, sans-serif\"";

/** Greedy word wrap by an approximate character budget. */
export function wrap(text: string, maxChars: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (!line) line = word;
    else if ((line + ' ' + word).length <= maxChars) line += ' ' + word;
    else { out.push(line); line = word; }
  }
  if (line) out.push(line);
  return out;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function textLines(lines: string[], x: number, y0: number, lh: number, attrs: string): string {
  return lines.map((l, i) => `<text x="${x}" y="${y0 + i * lh}" ${attrs}>${esc(l)}</text>`).join('');
}

export function wiresColumnSvg(n: WireCount, rule: WireRule): string {
  const id = `ah${n}`;
  const parts: string[] = [];
  let y = 0;

  // Header bar.
  parts.push(`<rect x="0" y="0" width="${W}" height="28" rx="5" fill="#111"/>`);
  parts.push(`<text x="${W / 2}" y="19" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">${n} WIRES</text>`);
  y = 28 + 16;

  const condW = 40; // chars per line inside a check box (11 px text, ~208 px wide)
  const actW = 26;  // chars per line inside an action box (bold 11.5 px, ~160 px wide)

  rule.checks.forEach((chk, i) => {
    // Check box: label + conditions joined by AND.
    const condLines: string[] = [];
    chk.conds.forEach((c, j) => {
      const t = j === 0 ? cap(condText(c)) : `and ${condText(c)}`;
      condLines.push(...wrap(t, condW));
    });
    const boxH = 10 + 12 + condLines.length * 14 + 4;
    parts.push(`<rect x="4" y="${y}" width="${W - 8}" height="${boxH}" rx="7" fill="#fff" stroke="#111" stroke-width="1.6"/>`);
    parts.push(`<text x="14" y="${y + 17}" font-size="9.5" font-weight="700" letter-spacing="0.6" fill="#444">CHECK ${i + 1}: IS THIS TRUE?</text>`);
    parts.push(textLines(condLines, 14, y + 33, 14, 'font-size="11.5" fill="#111"'));
    const checkBottom = y + boxH;

    // YES arrow down-right to the action box.
    const actLines = wrap(cap(actionText(chk.action, n)) + '.', actW);
    const actTop = checkBottom + 24;
    const actH = 12 + actLines.length * 15;
    const yesX = 140;
    parts.push(`<line x1="${yesX}" y1="${checkBottom}" x2="${yesX}" y2="${actTop - 2}" stroke="#111" stroke-width="1.6" marker-end="url(#${id})"/>`);
    parts.push(`<text x="${yesX + 7}" y="${checkBottom + 15}" font-size="10.5" font-weight="700" fill="#111">YES</text>`);
    parts.push(`<rect x="52" y="${actTop}" width="${W - 56}" height="${actH}" rx="4" fill="#e9e9e9" stroke="#111" stroke-width="2.2"/>`);
    parts.push(textLines(actLines, 62, actTop + 19, 15, 'font-size="12" font-weight="700" fill="#111"'));

    // NO line straight down on the left to the next box.
    const nextTop = actTop + actH + 22;
    parts.push(`<line x1="24" y1="${checkBottom}" x2="24" y2="${nextTop - 2}" stroke="#111" stroke-width="1.6" marker-end="url(#${id})"/>`);
    parts.push(`<text x="30" y="${checkBottom + 15}" font-size="10.5" font-weight="700" fill="#111">NO</text>`);
    y = nextTop;
  });

  // Otherwise box.
  const otherLines = wrap(cap(actionText(rule.otherwise, n)) + '.', 32);
  const oH = 10 + 12 + otherLines.length * 15 + 6;
  parts.push(`<rect x="4" y="${y}" width="${W - 8}" height="${oH}" rx="7" fill="#e9e9e9" stroke="#111" stroke-width="2.2"/>`);
  parts.push(`<text x="14" y="${y + 17}" font-size="9.5" font-weight="700" letter-spacing="0.6" fill="#444">OTHERWISE</text>`);
  parts.push(textLines(otherLines, 14, y + 34, 15, 'font-size="12" font-weight="700" fill="#111"'));
  y += oH + 2;

  const defs = `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#111"/></marker></defs>`;
  return `<svg class="wires-col" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${y}" width="${W}" height="${y}" ${FONT} role="img" aria-label="${n} wires decision map">${defs}${parts.join('')}</svg>`;
}
