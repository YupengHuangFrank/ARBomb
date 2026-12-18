import { describe, expect, it } from 'vitest';
import { COLOR, GLYPH, LOCK_ICON, MODULE, ROLE, TERM, TOOL } from '../../src/i18n/glossary';
import { LANGS, parseLang } from '../../src/i18n/lang';

describe('i18n', () => {
  it('every glossary entry has text in every language', () => {
    for (const table of [COLOR, GLYPH, LOCK_ICON, MODULE, ROLE, TERM, TOOL] as Record<string, Record<string, string>>[])
      for (const entry of Object.values(table)) for (const l of LANGS) expect(entry[l], JSON.stringify(entry)).toBeTruthy();
  });
  it('parses browser language tags', () => {
    expect(parseLang('zh-CN')).toBe('zh-Hans');
    expect(parseLang('zh')).toBe('zh-Hans');
    expect(parseLang('zh-TW')).toBe('zh-Hant');
    expect(parseLang('zh-HK')).toBe('zh-Hant');
    expect(parseLang('zh-Hant-TW')).toBe('zh-Hant');
    expect(parseLang('en-US')).toBe('en');
    expect(parseLang('fr')).toBeNull();
  });
});
