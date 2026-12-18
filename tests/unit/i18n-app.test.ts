import { describe, expect, it } from 'vitest';
import { REASON_TEXT } from '../../src/game/engine';
import { MODULE_NAMES } from '../../src/game/types';
import { APP, fmt, REASON, TRACKER_ERROR, tr } from '../../src/i18n/app';
import { BOMB_LABEL, COLOR_TAG, MODULE, PAPER } from '../../src/i18n/glossary';
import { LANGS, type L10n } from '../../src/i18n/lang';

const tables: Record<string, Record<string, L10n>> = { APP, REASON, TRACKER_ERROR, BOMB_LABEL, COLOR_TAG, PAPER };
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const CJK = /[㐀-鿿]/;

describe('app strings', () => {
  for (const [name, table] of Object.entries(tables)) {
    it(`${name}: every entry has all three languages with the same placeholders`, () => {
      for (const [key, entry] of Object.entries(table)) {
        for (const l of LANGS) expect(entry[l], `${name}.${key} ${l}`).toBeTruthy();
        const want = placeholders(entry.en);
        expect(placeholders(entry['zh-Hans']), `${name}.${key}`).toEqual(want);
        expect(placeholders(entry['zh-Hant']), `${name}.${key}`).toEqual(want);
        expect(entry['zh-Hans'], `${name}.${key} is translated`).toMatch(CJK);
        expect(entry['zh-Hant'], `${name}.${key} is translated`).toMatch(CJK);
      }
    });
  }

  it('English matches the game core texts the tests rely on', () => {
    for (const r of Object.keys(REASON_TEXT) as (keyof typeof REASON_TEXT)[]) expect(REASON[r].en).toBe(REASON_TEXT[r]);
    for (const m of Object.keys(MODULE_NAMES) as (keyof typeof MODULE_NAMES)[]) expect(MODULE[m].en).toBe(MODULE_NAMES[m]);
  });

  it('fills placeholders', () => {
    expect(fmt('R{round} · Team {team}', { round: 2, team: 'B' })).toBe('R2 · Team B');
    expect(tr(APP.hudLabel, 'zh-Hans', { round: 1, team: 'A' })).toBe('第1回合 · A 队');
    expect(tr(APP.hudLabel, 'zh-Hant', { round: 1, team: 'A' })).toBe('第1回合 · A 隊');
    expect(fmt('{missing}')).toBe('{missing}');
  });
});
