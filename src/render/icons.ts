// Padlock icons on a 100 x 100 grid (shared by the 3D padlock and the printed manual). No three.js here.
import type { LockIcon } from '../game/types';

export const LOCK_ICON_PATHS: Record<LockIcon, { d: string; fill: boolean }> = {
  bolt: { d: 'M58 6 L22 56 H46 L38 94 L78 40 H54 Z', fill: true },
  drop: { d: 'M50 8 C50 8 20 46 20 64 A30 30 0 0 0 80 64 C80 46 50 8 50 8 Z', fill: true },
  eye: { d: 'M8 50 Q50 10 92 50 Q50 90 8 50 Z M36 50 A14 14 0 1 0 64 50 A14 14 0 1 0 36 50 Z', fill: true },
};

export function lockIconSvg(icon: LockIcon, size = 100): string {
  const { d } = LOCK_ICON_PATHS[icon];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><path d="${d}" fill="#111" fill-rule="evenodd"/></svg>`;
}
