// Shared helpers for the printable pages (manual.html and print.html). Browser-only, no three.js.
import { CLASSIC, checkWord, normaliseCode } from '../game/code';
import { saveLang } from '../i18n/detect';
import { LANGS, LANG_LABELS, htmlLang, type Lang } from '../i18n/lang';
import { S } from './strings';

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
export function codeFromUrl(search = location.search, lang: Lang = 'en'): PageCode {
  const raw = new URLSearchParams(search).get('code');
  const code = raw === null ? null : normaliseCode(raw);
  if (code) return { code, word: checkWord(code), note: null };
  const note = raw === null || raw.trim() === '' ? S.noCode(CLASSIC, lang) : S.badCode(raw, CLASSIC, lang);
  return { code: CLASSIC, word: checkWord(CLASSIC), note };
}

/** Inline colour swatch followed by the colour name. */
export const swatch = (color: string, label = color) =>
  `<span class="sw"><i style="background:${SWATCH[color] ?? color}"></i>${esc(label)}</span>`;

/** Links to the same page in each language, keeping every other URL parameter (code, …). */
function langSwitcher(lang: Lang, search: string): string {
  const links = LANGS.map((l) => {
    const p = new URLSearchParams(search);
    p.set('lang', l);
    const label = esc(LANG_LABELS[l]);
    return l === lang
      ? `<b class="lang-cur" lang="${htmlLang(l)}">${label}</b>`
      : `<a href="?${esc(p.toString())}" data-lang="${l}" lang="${htmlLang(l)}">${label}</a>`;
  }).join(' · ');
  return `<p class="langs">${esc(S.language[lang])}${lang === 'en' ? ':' : '：'} ${links}</p>`;
}

/** Screen-only instruction box (hidden when printing), with the language switcher. */
export function screenNote(lines: string[], warning: string | null, lang: Lang, search = location.search): string {
  const warn = warning ? `<p class="warn">${esc(warning)}</p>` : '';
  return `<div class="screen-only howto">${langSwitcher(lang, search)}${warn}${lines.map((l) => `<p>${l}</p>`).join('')}</div>`;
}

/** Set <html lang> (drives the CJK font stack) and remember a language picked with the switcher. */
export function applyLang(lang: Lang): void {
  document.documentElement.lang = htmlLang(lang);
  document.addEventListener('click', (ev) => {
    const a = (ev.target as Element | null)?.closest?.('a[data-lang]');
    if (a) saveLang(a.getAttribute('data-lang') as Lang);
  });
}

/** Wait for every image on the page (used before printing and by tests). */
export async function imagesReady(): Promise<void> {
  const imgs = [...document.images];
  await Promise.all(imgs.map((img) => (img.complete ? Promise.resolve() : img.decode().catch(() => undefined))));
}
