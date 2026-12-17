import { describe, expect, test } from 'vitest';
import { hash32, mulberry32, rngFor, shuffle, weighted } from '../../src/game/rng';

describe('rng', () => {
  test('hash32 is stable', () => {
    expect(hash32('FROST-27|check')).toMatchSnapshot();
    expect(hash32('')).toBe(hash32(''));
  });
  test('mulberry32 first 5 values for seed 1', () => {
    const r = mulberry32(1);
    expect(Array.from({ length: 5 }, r)).toMatchSnapshot();
  });
  test('rngFor is deterministic', () => {
    const a = rngFor('x'), b = rngFor('x');
    for (let i = 0; i < 10; i++) expect(a()).toBe(b());
  });
  test('shuffle is a permutation', () => {
    const xs = [1, 2, 3, 4, 5, 6];
    expect(shuffle(rngFor('s'), xs).sort()).toEqual(xs);
  });
  test('weighted respects zero weights', () => {
    const r = rngFor('w');
    for (let i = 0; i < 100; i++) expect(weighted(r, [['a', 0], ['b', 1]])).toBe('b');
  });
});
