// Language choice (DECISIONS 2026-12-17): English, Simplified Chinese, Traditional Chinese.
// Pure: no DOM. Browser detection lives in ./detect.ts.

export type Lang = 'en' | 'zh-Hans' | 'zh-Hant';
export const LANGS: readonly Lang[] = ['en', 'zh-Hans', 'zh-Hant'];
/** Each language's name in its own script, for the language picker. */
export const LANG_LABELS: Record<Lang, string> = { en: 'English', 'zh-Hans': '简体中文', 'zh-Hant': '繁體中文' };

/** A string in all three languages. */
export type L10n = Record<Lang, string>;
export const pick = (s: L10n, lang: Lang): string => s[lang];

/** Accepts our ids and common browser tags (zh, zh-CN, zh-TW, zh-HK, zh-Hant-TW, …). */
export function parseLang(raw: string | null | undefined): Lang | null {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();
  if (s === 'en' || s.startsWith('en-')) return 'en';
  if (!s.startsWith('zh')) return null;
  if (s.includes('hant') || /-(tw|hk|mo)\b/.test(s)) return 'zh-Hant';
  return 'zh-Hans';
}

/** BCP 47 tag for <html lang>. */
export const htmlLang = (l: Lang) => (l === 'en' ? 'en' : l);
