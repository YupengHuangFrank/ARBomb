// SPEC Appendix B: glyph paths on a 100 x 100 grid (stroke only, width 8, round caps and joins).
import type { Glyph } from './types';

export const GLYPH_PATHS: Record<Glyph, string> = {
  Waves: 'M12 40 Q24 24 36 40 T60 40 T84 40 M12 66 Q24 50 36 66 T60 66 T84 66',
  Comb: 'M15 30 H85 M22 30 V75 M36 30 V75 M50 30 V75 M64 30 V75 M78 30 V75',
  Fork: 'M30 15 V45 M50 15 V45 M70 15 V45 M30 45 Q30 60 50 60 Q70 60 70 45 M50 60 V88',
  Crown: 'M15 78 L22 28 L40 55 L50 20 L60 55 L78 28 L85 78 Z',
  Spiral: 'M50 50 A5 5 0 0 1 60 50 A10 10 0 0 1 40 50 A15 15 0 0 1 70 50 A20 20 0 0 1 30 50 A25 25 0 0 1 80 50',
  Anchor: 'M50 22 V85 M35 32 H65 M18 60 Q22 85 50 85 Q78 85 82 60 M43 15 A7 7 0 1 0 57 15 A7 7 0 1 0 43 15',
  Ladder: 'M32 12 V88 M68 12 V88 M32 28 H68 M32 50 H68 M32 72 H68',
  Kite: 'M50 10 L80 42 L50 90 L20 42 Z M20 42 H80 M50 10 V90',
  Bowtie: 'M15 25 L50 50 L15 75 Z M85 25 L50 50 L85 75 Z',
  Star: 'M50 10 L61 38 L90 38 L66 56 L75 86 L50 68 L25 86 L34 56 L10 38 L39 38 Z',
  Eye: 'M12 50 Q50 15 88 50 Q50 85 12 50 Z M40 50 A10 10 0 1 0 60 50 A10 10 0 1 0 40 50',
  Moon: 'M62 15 A35 35 0 1 0 62 85 A40 40 0 0 1 62 15 Z',
};

/** Standalone SVG for one glyph (used by the manual and the art script). */
export function glyphSvg(g: Glyph, size = 100, stroke = '#111'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">` +
    `<path d="${GLYPH_PATHS[g]}" fill="none" stroke="${stroke}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
