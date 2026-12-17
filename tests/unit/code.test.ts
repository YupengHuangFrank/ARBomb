import { describe, expect, test } from 'vitest';
import { checkWord, newGameCode, normaliseCode } from '../../src/game/code';
import { CHECK_WORDS, CODE_WORDS } from '../../src/game/words';

describe('game code', () => {
  test.each([
    ['FROST-27', 'FROST-27'], ['frost27', 'FROST-27'], ['  frost-27 ', 'FROST-27'], ['classic-00', 'CLASSIC-00'],
    ['ABC-01', 'ABC-01'], ['ABCDEFGH-99', 'ABCDEFGH-99'], ['blizzard05', 'BLIZZARD-05'],
  ])('%s -> %s', (i, o) => expect(normaliseCode(i)).toBe(o));
  test.each(['', 'AB-12', 'ABCDEFGHI-12', 'FROST-2', 'FROST-273', 'FR0ST-27', 'FROST 27', 'FROST--27', '27-FROST'])(
    'invalid %j', (i) => expect(normaliseCode(i)).toBeNull());
  test('check word is from the list and stable', () => {
    expect(CHECK_WORDS).toContain(checkWord('FROST-27'));
    expect(checkWord('FROST-27')).toBe(checkWord('FROST-27'));
  });
  test('new game codes are valid and never classic', () => {
    for (let w = 0; w < 60; w++) for (let d = 0; d < 100; d += 7) {
      const c = newGameCode(w, d);
      expect(normaliseCode(c)).toBe(c);
      expect(c).not.toBe('CLASSIC-00');
    }
    expect(CODE_WORDS.every((w) => w.length >= 3 && w.length <= 8)).toBe(true);
  });
});
