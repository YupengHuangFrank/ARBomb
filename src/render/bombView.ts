// The whole bomb: casing, edgework, slots, modules, timer, focus outline, defuse/explode animation (SPEC 19).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { GameEvent } from '../game/engine';
import type { Bomb, ModuleId } from '../game/types';
import { box, COLORS, DIM, label, mat, orient, setLed, slotPosition, led, type Interactive } from './common';
import {
  blankCover, GyroView, KeypadView, ModuleView, PulseView, TimerView, ToolLockView, WiresView, type ViewCtx,
} from './modules';
import { BOMB_LABEL } from '../i18n/glossary';
import type { Lang } from '../i18n/lang';
import { fontFor, SANS, staticText } from './textures';

export interface CasingOverride {
  casing: THREE.Object3D;                       // replaces the procedural casing
  anchors: Map<string, THREE.Object3D>;         // named anchors from bomb.glb (SPEC 30)
}

export class BombView {
  root = new THREE.Group();
  casing: THREE.Object3D;
  modules = new Map<ModuleId, ModuleView>();
  timer = new TimerView();
  private outline: THREE.Group;
  private focusId: ModuleId | null = null;
  readonly indicatorLamps: { ICE: THREE.Mesh; VOX: THREE.Mesh };
  private endAt = -1;
  private endKind: 'defused' | 'exploded' | null = null;

  private lang: Lang;

  constructor(readonly bomb: Bomb, opts: { colourTags: boolean; override?: CasingOverride | null; lang?: Lang }) {
    this.lang = opts.lang ?? 'en';
    const C = DIM.casing;
    if (opts.override) {
      this.casing = opts.override.casing;
    } else {
      const m = new THREE.Mesh(new RoundedBoxGeometry(C.x, C.y, C.z, 4, C.r), mat.casing());
      m.position.z = C.z / 2;
      this.casing = m;
    }
    this.root.add(this.casing);

    // Slots
    bomb.slots.forEach((s, i) => {
      const p = slotPosition(i);
      let g: THREE.Object3D;
      if (s === 'timer') g = this.timer.group;
      else if (s === 'blank') g = blankCover();
      else {
        const v = this.makeModule(s, opts.colourTags);
        this.modules.set(s, v);
        g = v.group;
      }
      g.position.copy(p);
      this.root.add(g);
    });

    // Serial plate on the back face (+Y), readable from behind.
    const serial = label(staticText(bomb.edgework.serial, { width: 1536, height: 256, bg: '#e8e2d0', color: '#111111' }), 0.3, 0.06);
    serial.position.set(0, C.y / 2 + 0.0015, C.z / 2);
    orient(serial, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
    this.root.add(serial);
    const sn = label(staticText(BOMB_LABEL.serialNo[this.lang], { width: 1024, height: 256, bg: '#3a3f44', color: '#cfd6dc', size: 130, font: fontFor(this.lang, SANS) }), 0.12, 0.03);
    sn.position.set(0, C.y / 2 + 0.0015, C.z / 2 + 0.048);
    orient(sn, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
    this.root.add(sn);

    // Batteries on both side faces (±X), horizontal along y.
    const ys = [-0.15, 0, 0.15];
    const addBatteries = (count: number, sign: 1 | -1) => {
      for (let i = 0; i < count; i++) {
        const g = new THREE.Group();
        const holder = box(0.012, 0.1, 0.04, mat.dark());
        holder.position.x = sign * 0.006;
        g.add(holder);
        const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 20),
          new THREE.MeshStandardMaterial({ color: 0x2e7d32, metalness: 0.3, roughness: 0.5 }));
        cell.position.x = sign * 0.03;
        g.add(cell);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.018, 20), mat.metal());
        cap.position.set(sign * 0.03, 0.045 - 0.009, 0);
        g.add(cap);
        g.position.set(sign * (C.x / 2), ys[i], C.z / 2);
        this.root.add(g);
      }
    };
    addBatteries(bomb.edgework.batteries.left, -1);
    addBatteries(bomb.edgework.batteries.right, 1);

    // Indicators on the front face (−Y): ICE left, VOX right.
    const mkInd = (name: 'ICE' | 'VOX', x: number) => {
      const lamp = led(0.018);
      lamp.position.set(x, -C.y / 2 - 0.01, C.z * 0.68);
      this.root.add(lamp);
      if (bomb.edgework.lit[name]) setLed(lamp, COLORS.indicatorLit);
      const lbl = label(staticText(name, { width: 768, height: 256, bg: '#e8e2d0', color: '#111111' }), 0.075, 0.025);
      lbl.position.set(x, -C.y / 2 - 0.0015, C.z * 0.3);
      orient(lbl, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0));
      this.root.add(lbl);
      return lamp;
    };
    this.indicatorLamps = { ICE: mkInd('ICE', -0.18), VOX: mkInd('VOX', 0.18) };

    // Focus outline: a glowing frame mesh (SPEC 18).
    this.outline = new THREE.Group();
    const om = new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: 0.9, toneMapped: false, depthTest: false });
    const w = DIM.slot.x + 0.012, h = DIM.slot.y + 0.012, t = 0.004;
    for (const [x, y, sx, sy] of [[0, h / 2, w, t], [0, -h / 2, w, t], [w / 2, 0, t, h], [-w / 2, 0, t, h]]) {
      const b = box(sx, sy, 0.003, om); b.position.set(x, y, 0.002); b.renderOrder = 10; this.outline.add(b);
    }
    this.outline.visible = false;
    this.root.add(this.outline);
  }

  private makeModule(id: ModuleId, tags: boolean): ModuleView {
    switch (id) {
      case 'wires': return new WiresView(this.bomb, tags, this.lang);
      case 'keypad': return new KeypadView(this.bomb);
      case 'pulse': return new PulseView(this.bomb, tags, this.lang);
      case 'gyro': return new GyroView(this.bomb, this.lang);
      case 'toollock': return new ToolLockView(this.bomb);
    }
  }

  get focused() { return this.focusId; }

  setFocus(id: ModuleId | null) {
    this.focusId = id;
    if (id) {
      const v = this.modules.get(id)!;
      this.outline.position.copy(v.group.position);
    }
    this.outline.visible = !!id;
  }

  /** Module whose plate (or parts) the ray hits first, or null. */
  hitModule(ray: THREE.Raycaster): ModuleId | null {
    const objs: THREE.Object3D[] = [];
    const owner = new Map<THREE.Object3D, ModuleId>();
    for (const [id, v] of this.modules) for (const o of v.hit) { objs.push(o); owner.set(o, id); }
    const hits = ray.intersectObjects(objs, false);
    return hits.length ? owner.get(hits[0].object)! : null;
  }

  interactivesOf(id: ModuleId): Interactive[] {
    return this.modules.get(id)?.interactives ?? [];
  }

  allInteractives(): Interactive[] {
    return [...this.modules.values()].flatMap((m) => m.interactives);
  }

  onEvent(ev: GameEvent, ctx: ViewCtx) {
    for (const v of this.modules.values()) v.onEvent(ev, ctx);
    if (ev.t === 'defused' || ev.t === 'exploded') { this.endKind = ev.t; this.endAt = ctx.nowMs; this.setFocus(null); }
  }

  update(ctx: ViewCtx, clockText: string, clockVisible: boolean) {
    for (const v of this.modules.values()) v.update(ctx);
    this.timer.update(clockText, clockVisible, ctx.engine.strikes);
    if (this.outline.visible) {
      const k = 0.6 + 0.4 * Math.sin(ctx.nowMs / 180);
      for (const c of this.outline.children) ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = k;
    }
    if (this.endKind === 'defused') {
      for (const v of this.modules.values()) setLed(v.statusLed, COLORS.ledGreen);
    } else if (this.endKind === 'exploded') {
      const t = (ctx.nowMs - this.endAt) / 1000;
      const s = 1 + Math.min(1, t / 0.25) * 0.3;
      this.root.scale.setScalar(s);
      this.root.visible = t < 0.3;
    }
  }

  dispose() {
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
    });
  }
}
