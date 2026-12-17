import { int, pick, rngFor } from '../../src/game/rng';
import { CODE_WORDS } from '../../src/game/words';
import type { Edgework } from '../../src/game/types';

/** Edgework builder for test vectors (edgework not mentioned is irrelevant). */
export function edge(p: { serial?: string; batteries?: number; ICE?: boolean; VOX?: boolean } = {}): Edgework {
  const b = p.batteries ?? 0;
  return {
    serial: p.serial ?? 'BCDFG1',
    batteries: { left: Math.min(b, 3), right: Math.max(0, b - 3) },
    lit: { ICE: p.ICE ?? false, VOX: p.VOX ?? false },
  };
}

/** n distinct pseudo-random valid codes, deterministic per salt. */
export function testCodes(n: number, salt = 'unit'): string[] {
  const r = rngFor(`testcodes|${salt}`);
  const out = new Set<string>();
  while (out.size < n) {
    const word = r() < 0.7 ? pick(r, CODE_WORDS) : Array.from({ length: 3 + int(r, 6) }, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[int(r, 26)]).join('');
    const c = `${word}-${String(int(r, 100)).padStart(2, '0')}`;
    if (c !== 'CLASSIC-00') out.add(c);
  }
  return [...out];
}
