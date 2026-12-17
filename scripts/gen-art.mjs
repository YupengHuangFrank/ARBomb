// SPEC section 24: generate original plate and tool-card art as SVG, rasterise with resvg.
// Writes art/*.svg, public/targets/compile/*.png (compile size) and public/print/*.png (300 dpi).
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, withTs } from './lib/load-ts.mjs';

const PALETTE = ['#111111', '#e63946', '#1d3557', '#f1c40f', '#2a9d8f', '#ffffff'];
const BG = '#f4efe6';
const FONT = 'Arial, Helvetica, sans-serif';
export const TOOLS = ['Fuse', 'Magnet', 'Torch', 'Key', 'Scanner', 'Cutter'];

const dirs = { art: join(root, 'art'), compile: join(root, 'public/targets/compile'), print: join(root, 'public/print') };
for (const d of Object.values(dirs)) mkdirSync(d, { recursive: true });

function render(svg, width) {
  return new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { loadSystemFonts: true, defaultFontFamily: 'Arial' },
    background: BG,
  }).render().asPng();
}

/** Random shape soup. `keep(x, y, r)` returns false for positions to skip. */
function shapes(rng, count, w, h, keep, scale = 1) {
  const f = (n) => n.toFixed(1);
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 50) {
    const x = rng() * w, y = rng() * h;
    const size = (14 + rng() * 60) * scale;
    if (!keep(x, y, size)) continue;
    const fill = PALETTE[Math.floor(rng() * PALETTE.length)];
    const kind = rng();
    const outline = `stroke="#111111" stroke-width="${3 * scale}" stroke-linejoin="round"`;
    if (kind < 0.33) {
      out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(size * 0.6)}" fill="${fill}" ${outline}/>`);
    } else if (kind < 0.75) {
      const sides = 3 + Math.floor(rng() * 4);
      const rot = rng() * Math.PI * 2;
      const pts = [];
      for (let i = 0; i < sides; i++) {
        const a = rot + (i * 2 * Math.PI) / sides;
        const rr = size * (0.6 + rng() * 0.5);
        pts.push(`${f(x + rr * Math.cos(a))},${f(y + rr * Math.sin(a))}`);
      }
      out.push(`<polygon points="${pts.join(' ')}" fill="${fill}" ${outline}/>`);
    } else {
      const a = rng() * Math.PI;
      const L = size * 1.6;
      const color = fill === '#ffffff' ? '#111111' : fill;
      out.push(`<line x1="${f(x - L * Math.cos(a))}" y1="${f(y - L * Math.sin(a))}" x2="${f(x + L * Math.cos(a))}" y2="${f(y + L * Math.sin(a))}" stroke="${color}" stroke-width="${f((6 + rng() * 8) * scale)}" stroke-linecap="round"/>`);
    }
  }
  return out.join('\n');
}

function plateSvg(rngFor, team) {
  const W = 1024, H = 768, bar = Math.round(H * 0.06);
  const rng = rngFor(`art|plate-${team.toLowerCase()}`);
  const body = shapes(rng, 160, W, H - bar, (x, y) => !(x < 190 && y < 190));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="${BG}"/>
${body}
<rect x="0" y="${H - bar}" width="${W}" height="${bar}" fill="#000000"/>
<text x="${W / 2}" y="${H - bar / 2}" fill="#ffffff" font-family="${FONT}" font-weight="bold" font-size="${Math.round(bar * 0.62)}" text-anchor="middle" dominant-baseline="central" letter-spacing="4">FRONT · TEAM ${team}</text>
<circle cx="95" cy="95" r="78" fill="#ffffff" stroke="#111111" stroke-width="8"/>
<text x="95" y="97" fill="#111111" font-family="${FONT}" font-weight="bold" font-size="112" text-anchor="middle" dominant-baseline="central">${team}</text>
</svg>`;
}

// Simple tool pictograms on a 200 x 200 box (centre 100,100), thick strokes.
const S = 'stroke="#111111" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"';
const PICTO = {
  Fuse: `<rect x="40" y="80" width="120" height="40" rx="8" fill="#f1c40f" ${S}/><rect x="22" y="72" width="22" height="56" rx="4" fill="#bbbbbb" ${S}/><rect x="156" y="72" width="22" height="56" rx="4" fill="#bbbbbb" ${S}/>`,
  Magnet: `<path d="M50 40 V110 A50 50 0 0 0 150 110 V40 H118 V110 A18 18 0 0 1 82 110 V40 Z" fill="#e63946" ${S}/><rect x="50" y="40" width="32" height="26" fill="#cccccc" ${S}/><rect x="118" y="40" width="32" height="26" fill="#cccccc" ${S}/>`,
  Torch: `<rect x="80" y="90" width="40" height="90" rx="6" fill="#1d3557" ${S}/><path d="M60 40 H140 L120 90 H80 Z" fill="#888888" ${S}/><ellipse cx="100" cy="40" rx="40" ry="10" fill="#ffe680" ${S}/>`,
  Key: `<circle cx="60" cy="100" r="32" fill="none" ${S}/><path d="M92 100 H175 M150 100 V128 M168 100 V122" fill="none" ${S}/>`,
  Scanner: `<rect x="30" y="60" width="140" height="80" rx="10" fill="#2a9d8f" ${S}/><line x1="50" y1="100" x2="150" y2="100" stroke="#e63946" stroke-width="10" stroke-linecap="round"/>`,
  Cutter: `<rect x="92" y="20" width="16" height="160" rx="6" fill="#cccccc" ${S} transform="rotate(35 100 100)"/><rect x="92" y="20" width="16" height="160" rx="6" fill="#e63946" ${S} transform="rotate(-35 100 100)"/><circle cx="100" cy="100" r="10" fill="#111111"/>`,
};

function cardSvg(rngFor, tool) {
  const W = 500, H = 700;
  const rng = rngFor(`art|card-${tool.toLowerCase()}`);
  const inner = { x: 80, y: 120, w: 340, h: 460 };
  const body = shapes(rng, 70, W, H, (x, y, r) => x + r < inner.x || x - r > inner.x + inner.w || y + r < inner.y || y - r > inner.y + inner.h, 0.8);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="${BG}"/>
${body}
<rect x="${inner.x}" y="${inner.y}" width="${inner.w}" height="${inner.h}" rx="28" fill="#ffffff" stroke="#111111" stroke-width="6"/>
<g transform="translate(${W / 2 - 130} ${inner.y + 40}) scale(1.3)">${PICTO[tool]}</g>
<text x="${W / 2}" y="${inner.y + inner.h - 70}" fill="#111111" font-family="${FONT}" font-weight="bold" font-size="64" text-anchor="middle" dominant-baseline="central">${tool.toUpperCase()}</text>
</svg>`;
}

function glyphSheet(GLYPHS, glyphSvgInner) {
  const cell = 160;
  const cells = GLYPHS.map((g, i) => {
    const x = (i % 4) * cell, y = Math.floor(i / 4) * cell;
    return `<g transform="translate(${x + 30} ${y + 10})">${glyphSvgInner(g)}</g><text x="${x + cell / 2}" y="${y + 135}" font-family="${FONT}" font-size="20" text-anchor="middle">${g}</text>`;
  }).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${cell * 4}" height="${cell * 3}" viewBox="0 0 ${cell * 4} ${cell * 3}"><rect width="100%" height="100%" fill="#ffffff"/>${cells}</svg>`;
}

await withTs(['/src/game/rng.ts', '/src/game/glyphs.ts', '/src/game/types.ts'], async (rng, glyphs, types) => {
  const write = (name, svg, compileW, printW) => {
    writeFileSync(join(dirs.art, `${name}.svg`), svg);
    writeFileSync(join(dirs.compile, `${name}.png`), render(svg, compileW));
    writeFileSync(join(dirs.print, `${name}.png`), render(svg, printW));
    console.log('wrote', name);
  };
  write('plate-a', plateSvg(rng.rngFor, 'A'), 1024, 3000);
  write('plate-b', plateSvg(rng.rngFor, 'B'), 1024, 3000);
  for (const t of TOOLS) write(`card-${t.toLowerCase()}`, cardSvg(rng.rngFor, t), 500, 750);
  const inner = (g) => `<path d="${glyphs.GLYPH_PATHS[g]}" fill="none" stroke="#111" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
  const sheet = glyphSheet(types.GLYPHS, inner);
  writeFileSync(join(dirs.art, 'glyphs.svg'), sheet);
  writeFileSync(join(dirs.art, 'glyphs.png'), render(sheet, 640));
  console.log('wrote glyphs');
});
