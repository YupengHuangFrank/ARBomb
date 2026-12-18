// Canvas textures for all text and icons on the bomb (SPEC 19.3).
import * as THREE from 'three';
import { GLYPH_PATHS } from '../game/glyphs';
import type { Glyph, LockIcon } from '../game/types';
import { CJK_FONTS } from '../i18n/app';
import type { Lang } from '../i18n/lang';
import { LOCK_ICON_PATHS } from './icons';

export const MONO = '"Courier New", ui-monospace, Menlo, Consolas, monospace';
export const SANS = 'system-ui, sans-serif';

/** Font stack for bomb text in a language: the Latin font first, then CJK system fonts for Chinese. */
export const fontFor = (lang: Lang, base = MONO) =>
  lang === 'en' ? base : `${base.replace(/,\s*(monospace|sans-serif)\s*$/, '')}, ${CJK_FONTS[lang]}`;

export interface TextTex { tex: THREE.CanvasTexture; canvas: HTMLCanvasElement; draw(text: string): void }

/** A text texture with at least 256 px of height per line. Redraws only when the text changes. */
export function textTexture(opts: {
  width?: number; height?: number; color?: string; bg?: string; font?: string; size?: number; align?: CanvasTextAlign;
  glow?: string;
}): TextTex {
  const canvas = document.createElement('canvas');
  canvas.width = opts.width ?? 1024;
  canvas.height = opts.height ?? 256;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  let last: string | null = null;
  const draw = (text: string) => {
    if (text === last) return;
    last = text;
    ctx.fillStyle = opts.bg ?? '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Shrink to fit: translated labels can be wider than the English ones.
    let size = opts.size ?? Math.round(canvas.height * 0.72);
    ctx.font = `bold ${size}px ${opts.font ?? MONO}`;
    const room = canvas.width - 48;
    const w = ctx.measureText(text).width;
    if (w > room) { size = Math.floor(size * room / w); ctx.font = `bold ${size}px ${opts.font ?? MONO}`; }
    ctx.textAlign = opts.align ?? 'center';
    ctx.textBaseline = 'middle';
    if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = 18; }
    ctx.fillStyle = opts.color ?? '#fff';
    const x = ctx.textAlign === 'center' ? canvas.width / 2 : ctx.textAlign === 'left' ? 24 : canvas.width - 24;
    ctx.fillText(text, x, canvas.height / 2 + 6);
    ctx.shadowBlur = 0;
    tex.needsUpdate = true;
  };
  return { tex, canvas, draw };
}

export function staticText(text: string, opts: Parameters<typeof textTexture>[0] = {}): THREE.CanvasTexture {
  const t = textTexture(opts);
  t.draw(text);
  return t.tex;
}

const cache = new Map<string, THREE.CanvasTexture>();

/** Glyph key face: black stroke on ivory, 256 px, stroke 10 on the 100-unit grid (SPEC 11.2). */
export function glyphTexture(g: Glyph): THREE.CanvasTexture {
  const key = `glyph:${g}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f3ecd8';
  ctx.fillRect(0, 0, 256, 256);
  ctx.save();
  ctx.translate(28, 28);
  ctx.scale(2, 2);
  ctx.lineWidth = 8; // Appendix B stroke width; 10 clogs the Spiral at this size (DECISIONS.md)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#111';
  ctx.stroke(new Path2D(GLYPH_PATHS[g]));
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

/** Padlock icon on a brass body. */
export function lockIconTexture(icon: LockIcon): THREE.CanvasTexture {
  const key = `lock:${icon}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(0, 0, 256, 256);
  ctx.save();
  ctx.translate(28, 28);
  ctx.scale(2, 2);
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#111';
  ctx.fillStyle = '#111';
  const { d, fill } = LOCK_ICON_PATHS[icon];
  const p = new Path2D(d);
  if (fill) ctx.fill(p, 'evenodd'); else ctx.stroke(p);
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

/** Small round letter tag (colour tags, SPEC 19.6). */
export function letterTexture(letter: string, font = MONO): THREE.CanvasTexture {
  const key = `letter:${letter}:${font}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(128, 128, 120, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 14; ctx.strokeStyle = '#111'; ctx.stroke();
  ctx.fillStyle = '#111';
  ctx.font = `bold ${letter.length > 1 || /[^\x00-\x7f]/.test(letter) ? 140 : 170}px ${font}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(letter, 128, 140);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

/** Soft round sprite for sparks and glows. */
export function sparkTexture(): THREE.CanvasTexture {
  const hit = cache.get('spark');
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,220,1)');
  g.addColorStop(0.3, 'rgba(255,200,60,0.9)');
  g.addColorStop(1, 'rgba(255,120,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  cache.set('spark', tex);
  return tex;
}
