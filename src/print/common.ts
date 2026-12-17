// Shared helpers for the printable pages (manual.html and print.html). Browser-only, no three.js.
import { CLASSIC, checkWord, normaliseCode } from '../game/code';

/** SPEC Appendix C wire / lamp colours used for swatches. */
export const SWATCH: Record<string, string> = {
  red: '#e53935',
  blue: '#1e63d6',
  yellow: '#ffd400',
  white: '#f5f5f5',
  black: '#1a1a1a',
};

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export interface PageCode {
  code: string;
  word: string;
  /** Set when the URL had no valid code and CLASSIC-00 was used instead. */
  note: string | null;
}

/** Read `?code=` from the URL. Missing or invalid: fall back to CLASSIC-00 with an on-screen note. */
export function codeFromUrl(search = location.search): PageCode {
  const raw = new URLSearchParams(search).get('code');
  const code = raw === null ? null : normaliseCode(raw);
  if (code) return { code, word: checkWord(code), note: null };
  const note = raw === null || raw.trim() === ''
    ? `No game code in the link, so this shows ${CLASSIC}. Open this page from the game's setup screen to print the pages for your code.`
    : `"${raw}" is not a valid game code (codes look like FROST-27), so this shows ${CLASSIC}.`;
  return { code: CLASSIC, word: checkWord(CLASSIC), note };
}

/** Inline colour swatch followed by the colour name. */
export const swatch = (color: string, label = color) =>
  `<span class="sw"><i style="background:${SWATCH[color] ?? color}"></i>${esc(label)}</span>`;

/** Screen-only instruction box (hidden when printing). */
export function screenNote(lines: string[], warning: string | null): string {
  const warn = warning ? `<p class="warn">${esc(warning)}</p>` : '';
  return `<div class="screen-only howto">${warn}${lines.map((l) => `<p>${l}</p>`).join('')}</div>`;
}

/** Wait for every image on the page (used before printing and by tests). */
export async function imagesReady(): Promise<void> {
  const imgs = [...document.images];
  await Promise.all(imgs.map((img) => (img.complete ? Promise.resolve() : img.decode().catch(() => undefined))));
}
