// Module views (SPEC 11): geometry, interactive anchors and per-frame updates.
import * as THREE from 'three';
import type { GameEvent, RoundEngine } from '../game/engine';
import type { GyroSim } from '../game/gyro';
import { BUBBLE_RADIUS, formatFreq, ringCentres, RING_RADIUS } from '../game/modules/others';
import type { Bomb, Glyph, ModuleId, PulseColor, RingColor, Tool } from '../game/types';
import { box, COLORS, DIM, label, led, mat, setLed, type Interactive } from './common';
import { BOMB_LABEL, COLOR_TAG } from '../i18n/glossary';
import type { Lang } from '../i18n/lang';
import { fontFor, glyphTexture, letterTexture, lockIconTexture, MONO, SANS, sparkTexture, staticText, textTexture } from './textures';

export interface ViewCtx {
  engine: RoundEngine;
  nowMs: number;        // animation time (performance clock)
  dt: number;           // seconds
  gyro: GyroSim | null;
  gyroFallback: boolean;
  colourTags: boolean;
}

export abstract class ModuleView {
  group = new THREE.Group();
  plate: THREE.Mesh;
  hit: THREE.Object3D[] = [];
  interactives: Interactive[] = [];
  statusLed = led();
  private ledBlinkUntil = 0;

  constructor(readonly id: ModuleId) {
    this.plate = box(DIM.slot.x, DIM.slot.y, DIM.slot.raise, mat.plate());
    this.plate.position.z = -DIM.slot.raise / 2;
    this.group.add(this.plate);
    this.hit.push(this.plate);
    this.statusLed.position.set(DIM.slot.x / 2 - 0.016, DIM.slot.y / 2 - 0.016, 0.004);
    this.group.add(this.statusLed);
  }

  blinkLed(nowMs: number) { this.ledBlinkUntil = nowMs + 300; }

  update(ctx: ViewCtx) {
    const solved = ctx.engine.isSolved(this.id);
    setLed(this.statusLed, solved || ctx.nowMs < this.ledBlinkUntil ? COLORS.ledGreen : null);
  }

  onEvent(_ev: GameEvent, _ctx: ViewCtx) {}

  protected addInteractive(id: string, anchor: THREE.Object3D, action: Interactive['action'], repeat = false) {
    this.interactives.push({ id, module: this.id, anchor, action, repeat });
  }
}

// ---------------- Wires (11.1) ----------------
/** Colour tag (SPEC 19.6): R/B/Y/W/K in English, the colour's character in Chinese. */
const colourTag = (c: keyof typeof COLOR_TAG, lang: Lang) => letterTexture(COLOR_TAG[c][lang], fontFor(lang));

export class WiresView extends ModuleView {
  private wires: { whole: THREE.Mesh; halves: THREE.Group; tag?: THREE.Mesh; cut: boolean }[] = [];
  private sparks: { s: THREE.Sprite; until: number }[] = [];

  constructor(bomb: Bomb, colourTags: boolean, lang: Lang = 'en') {
    super('wires');
    const ws = bomb.wires!;
    const n = ws.length;
    const spacing = 0.21 / (n + 1);
    const posts = box(0.22, 0.02, 0.012, mat.dark());
    const posts2 = posts.clone();
    posts.position.set(0, -0.085, 0.006);
    posts2.position.set(0, 0.085, 0.006);
    this.group.add(posts, posts2);
    ws.forEach((c, i) => {
      const x = -0.105 + spacing * (i + 1);
      const material = new THREE.MeshStandardMaterial({ color: COLORS.wire[c], roughness: 0.45, metalness: 0.1 });
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x, -0.08, 0.01), new THREE.Vector3(x, 0, 0.07), new THREE.Vector3(x, 0.08, 0.01));
      const whole = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.009, 10), material);
      this.group.add(whole);
      // Cut halves: droop and separate by 0.015.
      const halves = new THREE.Group();
      const h1 = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, -0.08, 0.01), new THREE.Vector3(x, -0.05, 0.045), new THREE.Vector3(x, -0.0075, 0.018));
      const h2 = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 0.0075, 0.018), new THREE.Vector3(x, 0.05, 0.045), new THREE.Vector3(x, 0.08, 0.01));
      halves.add(new THREE.Mesh(new THREE.TubeGeometry(h1, 12, 0.009, 10), material));
      halves.add(new THREE.Mesh(new THREE.TubeGeometry(h2, 12, 0.009, 10), material));
      const copper = new THREE.MeshStandardMaterial({ color: 0xc87533, metalness: 0.9, roughness: 0.3 });
      for (const y of [-0.0075, 0.0075]) {
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), copper);
        tip.position.set(x, y, 0.018);
        halves.add(tip);
      }
      halves.visible = false;
      this.group.add(halves);
      // Invisible hit cylinder (radius 0.45 x spacing) along y.
      const hitCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * spacing, 0.45 * spacing, 0.16, 8),
        new THREE.MeshBasicMaterial({ visible: false }));
      hitCyl.position.set(x, 0, 0.04);
      this.group.add(hitCyl);
      this.hit.push(hitCyl);
      const anchor = new THREE.Object3D();
      anchor.position.set(x, 0, 0.04);
      this.group.add(anchor);
      const pos = i + 1;
      this.addInteractive(`wire${pos}`, anchor, () => ({ t: 'cutWire', pos }));
      const entry: (typeof this.wires)[number] = { whole, halves, cut: false };
      if (colourTags) {
        const tag = label(colourTag(c, lang), 0.016, 0.016, true);
        tag.position.set(x, -0.1, 0.0125);
        this.group.add(tag);
        entry.tag = tag;
      }
      this.wires.push(entry);
    });
  }

  update(ctx: ViewCtx) {
    super.update(ctx);
    const cut = ctx.engine.progress.wires.cut;
    this.wires.forEach((w, i) => {
      const isCut = cut.includes(i + 1);
      w.whole.visible = !isCut;
      w.halves.visible = isCut;
    });
    this.sparks = this.sparks.filter((s) => {
      const left = s.until - ctx.nowMs;
      if (left <= 0) { this.group.remove(s.s); return false; }
      s.s.material.opacity = Math.min(1, left / 250);
      s.s.scale.setScalar(0.03 + 0.02 * (1 - left / 400));
      return true;
    });
  }

  onEvent(ev: GameEvent, ctx: ViewCtx) {
    if (ev.t !== 'wireCut') return;
    const w = this.wires[ev.pos - 1];
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.set((w.whole.geometry as THREE.TubeGeometry).parameters.path.getPoint(0.5).x, 0, 0.025);
    s.scale.setScalar(0.03);
    this.group.add(s);
    this.sparks.push({ s, until: ctx.nowMs + 400 });
  }
}

// ---------------- Keypad (11.2) ----------------
export class KeypadView extends ModuleView {
  private keys = new Map<Glyph, { mesh: THREE.Mesh; mats: THREE.MeshStandardMaterial[]; badUntil: number }>();

  constructor(bomb: Bomb) {
    super('keypad');
    const frame = box(0.21, 0.21, 0.008, mat.dark());
    frame.position.z = 0.004;
    this.group.add(frame);
    const off = 0.045 + 0.0075;
    const pos = [[-off, off], [off, off], [-off, -off], [off, -off]];
    bomb.keypad!.forEach((g, i) => {
      const side = new THREE.MeshStandardMaterial({ color: 0xd9cfb4, roughness: 0.7 });
      const top = new THREE.MeshStandardMaterial({ map: glyphTexture(g), roughness: 0.7 });
      const mats = [side, side, side, side, top, side];
      const key = box(0.09, 0.09, 0.02, mats);
      key.position.set(pos[i][0], pos[i][1], 0.008 + 0.01);
      this.group.add(key);
      this.hit.push(key);
      const anchor = new THREE.Object3D();
      anchor.position.set(0, 0, 0.01);
      key.add(anchor);
      this.addInteractive(`key:${g}`, anchor, () => ({ t: 'pressKey', glyph: g }));
      this.keys.set(g, { mesh: key, mats: [side, top], badUntil: 0 });
    });
  }

  update(ctx: ViewCtx) {
    super.update(ctx);
    const pressed = ctx.engine.progress.keypad.pressed;
    for (const [g, k] of this.keys) {
      const down = pressed.includes(g);
      k.mesh.position.z = 0.018 - (down ? 0.006 : 0);
      const bad = ctx.nowMs < k.badUntil;
      const tint = bad ? 0xff3b30 : down ? 0x3ddc84 : 0x000000;
      for (const m of k.mats) { m.emissive.setHex(tint); m.emissiveIntensity = tint ? 0.55 : 0; }
    }
  }

  onEvent(ev: GameEvent, ctx: ViewCtx) {
    if (ev.t === 'key' && !ev.ok) this.keys.get(ev.glyph)!.badUntil = ctx.nowMs + 400;
  }
}

// ---------------- Pulse light (11.3) ----------------
export const PULSE_CYCLE_MS = 3800;
/** Which colour index (0..2) is lit at time t in the blink cycle, or -1 for dark. */
export function pulsePhase(tMs: number): number {
  const t = ((tMs % PULSE_CYCLE_MS) + PULSE_CYCLE_MS) % PULSE_CYCLE_MS;
  if (t < 600) return 0;
  if (t < 800) return -1;
  if (t < 1400) return 1;
  if (t < 1600) return -1;
  if (t < 2200) return 2;
  return -1;
}

export class PulseView extends ModuleView {
  private lamp: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
  private display = textTexture({ width: 512, height: 256, color: '#ff4a3d', bg: '#120404', glow: '#ff2a1a' });
  private tag?: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private t0 = -1;

  constructor(private bomb: Bomb, colourTags: boolean, private lang: Lang = 'en') {
    super('pulse');
    // Hood in the back half, closed on every side except +X (real geometry, depth tested).
    const hood = new THREE.Group();
    const W = 0.075, H = 0.06, T = 0.004;
    const hm = mat.dark();
    const top = box(W, W, T, hm); top.position.set(0, 0, H - T / 2);
    const back = box(W, T, H, hm); back.position.set(0, W / 2 - T / 2, H / 2);
    const front = box(W, T, H, hm); front.position.set(0, -W / 2 + T / 2, H / 2);
    const left = box(T, W, H, hm); left.position.set(-W / 2 + T / 2, 0, H / 2);
    hood.add(top, back, front, left);
    hood.position.set(0.045, 0.055, 0);
    this.group.add(hood);
    this.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.018, 24, 16),
      new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x000000, roughness: 0.2 }));
    this.lamp.position.set(0.045, 0.055, 0.024);
    this.group.add(this.lamp);
    if (colourTags) {
      // Letter on the hood's outer back wall (+Y), readable from behind or the right.
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.03), new THREE.MeshBasicMaterial({ map: colourTag('red', lang), toneMapped: false }));
      tag.position.set(0.045, 0.055 + W / 2 + 0.001, 0.03);
      tag.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
        new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)));
      tag.visible = false;
      this.group.add(tag);
      this.tag = tag;
    }
    // Front half: display, arrows, SEND.
    const disp = label(this.display.tex, 0.11, 0.055, true);
    disp.position.set(0, -0.035, 0.0015);
    this.group.add(disp);
    this.display.draw(formatFreq(300));
    const mkBtn = (txt: string, x: number, y: number, w: number, font = MONO) => {
      const b = box(w, 0.035, 0.012, [mat.dark(), mat.dark(), mat.dark(), mat.dark(),
        new THREE.MeshStandardMaterial({ map: staticText(txt, { width: 512, height: 256, bg: '#2b3036', color: '#f2f2f2', font }) }), mat.dark()]);
      b.position.set(x, y, 0.006);
      this.group.add(b);
      this.hit.push(b);
      const a = new THREE.Object3D(); a.position.set(0, 0, 0.006); b.add(a);
      return a;
    };
    this.addInteractive('dialDown', mkBtn('◀', -0.085, -0.035, 0.04), () => ({ t: 'dialStep', dir: -1 }), true);
    this.addInteractive('dialUp', mkBtn('▶', 0.085, -0.035, 0.04), () => ({ t: 'dialStep', dir: 1 }), true);
    this.addInteractive('send', mkBtn(BOMB_LABEL.send[lang], 0, -0.088, 0.09, fontFor(lang)), () => ({ t: 'send' }));
  }

  update(ctx: ViewCtx) {
    super.update(ctx);
    if (this.t0 < 0) this.t0 = ctx.nowMs;
    this.display.draw(formatFreq(ctx.engine.progress.pulse.dial));
    const solved = ctx.engine.isSolved('pulse');
    const seq = this.bomb.pulse!;
    const ph = pulsePhase(ctx.nowMs - this.t0);
    let col: number | null = null;
    let c: PulseColor | null = null;
    if (solved) col = COLORS.ledGreen;
    else if (ph >= 0) { c = seq[ph]; col = COLORS.lamp[c]; }
    const m = this.lamp.material;
    // No point light: light spilling onto the hood would reveal the colour from the front.
    if (col === null) { m.color.setHex(0x222222); m.emissive.setHex(0); m.emissiveIntensity = 0; }
    else { m.color.setHex(col); m.emissive.setHex(col); m.emissiveIntensity = 2; }
    if (this.tag) {
      this.tag.visible = !!c;
      if (c) this.tag.material.map = colourTag(c, this.lang);
    }
  }
}

// ---------------- Gyro level (11.4) ----------------
export const DISH_R = 0.085;
const DISH_C = new THREE.Vector2(0.025, 0.02);

export class GyroView extends ModuleView {
  private bubble: THREE.Mesh;
  private arc: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  private arcValue = -1;
  private modeLabel: THREE.Mesh;
  private startBtn: THREE.Mesh;
  private centres: Record<RingColor, [number, number]>;

  constructor(bomb: Bomb, lang: Lang = 'en') {
    super('gyro');
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(DISH_R, DISH_R, 0.01, 48), mat.dark());
    dish.rotation.x = Math.PI / 2;
    dish.position.set(DISH_C.x, DISH_C.y, 0.005);
    this.group.add(dish);
    this.hit.push(dish);
    const face = new THREE.Mesh(new THREE.CircleGeometry(DISH_R * 0.98, 48), new THREE.MeshStandardMaterial({ color: 0x0d2230, roughness: 0.9 }));
    face.position.set(DISH_C.x, DISH_C.y, 0.0102);
    this.group.add(face);
    this.centres = ringCentres(bomb.gyro!);
    for (const c of Object.keys(this.centres) as RingColor[]) {
      const [x, y] = this.centres[c];
      const ring = new THREE.Mesh(new THREE.TorusGeometry(RING_RADIUS * DISH_R, 0.0022, 8, 40),
        new THREE.MeshStandardMaterial({ color: COLORS.ring[c], emissive: COLORS.ring[c], emissiveIntensity: 0.6 }));
      ring.position.set(DISH_C.x + x * DISH_R, DISH_C.y + y * DISH_R, 0.0108);
      this.group.add(ring);
    }
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(BUBBLE_RADIUS * DISH_R, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.5 }));
    this.bubble.position.set(DISH_C.x, DISH_C.y, 0.014);
    this.group.add(this.bubble);
    this.arc = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0016, 6, 40, 0.001),
      new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
    this.arc.position.z = 0.0115;
    this.group.add(this.arc);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(DISH_R, 48),
      new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.2, depthWrite: false }));
    glass.position.set(DISH_C.x, DISH_C.y, 0.02);
    this.group.add(glass);
    this.startBtn = box(0.05, 0.035, 0.012, [mat.dark(), mat.dark(), mat.dark(), mat.dark(),
      new THREE.MeshStandardMaterial({ map: staticText(BOMB_LABEL.start[lang], { width: 512, height: 256, bg: '#1f6f43', color: '#ffffff', font: fontFor(lang) }) }), mat.dark()]);
    this.startBtn.position.set(-DIM.slot.x / 2 + 0.035, -DIM.slot.y / 2 + 0.028, 0.006);
    this.group.add(this.startBtn);
    this.hit.push(this.startBtn);
    const a = new THREE.Object3D(); a.position.z = 0.006; this.startBtn.add(a);
    this.addInteractive('gyroStart', a, () => ({ t: 'gyroStart' }));
    this.modeLabel = label(staticText(BOMB_LABEL.tiltMode[lang], { width: 1024, height: 256, bg: '#5a6168', color: '#ffffff', size: 120, font: fontFor(lang, SANS) }), 0.08, 0.02, true);
    this.modeLabel.position.set(0.035, -DIM.slot.y / 2 + 0.012, 0.0005);
    this.modeLabel.visible = false;
    this.group.add(this.modeLabel);
  }

  update(ctx: ViewCtx) {
    super.update(ctx);
    const g = ctx.engine.progress.gyro;
    const solved = ctx.engine.isSolved('gyro');
    (this.startBtn.position as THREE.Vector3).z = g.started ? 0.003 : 0.006;
    this.modeLabel.visible = g.started && ctx.gyroFallback && !solved;
    const sim = ctx.gyro;
    const p = sim && g.started && !solved ? sim.bubble.p : [0, 0];
    this.bubble.position.set(DISH_C.x + p[0] * DISH_R, DISH_C.y + p[1] * DISH_R, 0.014);
    const step = ctx.engine.gyroStep();
    if (step && sim) {
      const [x, y] = this.centres[step.ring];
      this.arc.position.set(DISH_C.x + x * DISH_R, DISH_C.y + y * DISH_R, 0.0115);
      const v = Math.round((sim.holdSec / step.holdSec) * 40) / 40;
      if (v !== this.arcValue) {
        this.arcValue = v;
        this.arc.geometry.dispose();
        this.arc.geometry = new THREE.TorusGeometry(0.021, 0.0016, 6, 40, Math.max(0.001, v * Math.PI * 2));
      }
      this.arc.visible = v > 0;
    } else this.arc.visible = false;
  }

  onEvent(ev: GameEvent, ctx: ViewCtx) {
    if (ev.t === 'gyroStep') this.blinkLed(ctx.nowMs);
  }
}

// ---------------- Tool lock (11.5) ----------------
export class ToolLockView extends ModuleView {
  private panel = new THREE.Group();
  private shackle: THREE.Mesh;
  private solvedAt = -1;

  constructor(bomb: Bomb) {
    super('toollock');
    const p = box(0.2, 0.18, 0.012, mat.metal());
    p.position.z = 0.006;
    this.panel.add(p);
    for (const [x, y] of [[-0.09, 0.08], [0.09, 0.08], [-0.09, -0.08], [0.09, -0.08]]) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 12), mat.dark());
      s.rotation.x = Math.PI / 2; s.position.set(x, y, 0.013); this.panel.add(s);
    }
    const brass = new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.7, roughness: 0.35 });
    const iconMat = new THREE.MeshStandardMaterial({ map: lockIconTexture(bomb.toollock!), metalness: 0.4, roughness: 0.4 });
    const body = box(0.08, 0.07, 0.03, [brass, brass, brass, brass, iconMat, brass]);
    body.position.set(0, -0.015, 0.027);
    this.panel.add(body);
    this.shackle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0065, 10, 24, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xb8bec4, metalness: 0.9, roughness: 0.25 }));
    this.shackle.rotation.x = Math.PI / 2;
    this.shackle.position.set(0, 0.022, 0.03);
    this.panel.add(this.shackle);
    this.group.add(this.panel);
    this.hit.push(p, body);
  }

  update(ctx: ViewCtx) {
    super.update(ctx);
    if (ctx.engine.isSolved('toollock')) {
      if (this.solvedAt < 0) this.solvedAt = ctx.nowMs;
      const t = (ctx.nowMs - this.solvedAt) / 1000;
      this.shackle.position.z = 0.03 + Math.min(1, t / 0.3) * 0.02;
      const slide = Math.min(1, Math.max(0, (t - 0.3) / 0.5));
      this.panel.position.x = slide * 0.11;
      this.panel.scale.setScalar(1 - slide * 0.4);
    }
  }
}

// ---------------- Timer (slot 4) and blank covers ----------------
export class TimerView {
  group = new THREE.Group();
  digits = textTexture({ width: 1024, height: 384, color: '#ff2a1a', bg: '#070000', glow: '#ff2a1a', size: 300 });
  strikeLeds = [led(0.01), led(0.01), led(0.01)];
  plate: THREE.Mesh;

  constructor() {
    this.plate = box(DIM.slot.x, DIM.slot.y, DIM.slot.raise, mat.plate());
    this.plate.position.z = -DIM.slot.raise / 2;
    this.group.add(this.plate);
    const bezel = box(0.2, 0.1, 0.012, mat.black());
    bezel.position.set(0, 0.02, 0.006);
    this.group.add(bezel);
    const screen = label(this.digits.tex, 0.18, 0.0675, true);
    screen.position.set(0, 0.02, 0.0125);
    this.group.add(screen);
    this.strikeLeds.forEach((l, i) => { l.position.set(-0.04 + i * 0.04, -0.07, 0.006); this.group.add(l); });
    this.digits.draw('5:00');
  }

  update(text: string, visible: boolean, strikes: number) {
    this.digits.draw(visible ? text : ' ');
    this.strikeLeds.forEach((l, i) => setLed(l, i < strikes ? COLORS.strikeRed : null));
  }
}

export function blankCover(): THREE.Group {
  const g = new THREE.Group();
  const p = box(DIM.slot.x, DIM.slot.y, DIM.slot.raise + 0.004, mat.metal());
  p.position.z = -DIM.slot.raise / 2 + 0.002;
  g.add(p);
  for (const [x, y] of [[-0.1, 0.09], [0.1, 0.09], [-0.1, -0.09], [0.1, -0.09]]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.005, 14), mat.dark());
    s.rotation.x = Math.PI / 2; s.position.set(x, y, 0.005); g.add(s);
    const slot = box(0.011, 0.002, 0.001, mat.black());
    slot.position.set(x, y, 0.0078); slot.rotation.z = (x * y > 0 ? 1 : -1) * 0.6; g.add(slot);
  }
  return g;
}

export type AnyModuleView = WiresView | KeypadView | PulseView | GyroView | ToolLockView;
export type { Tool };
