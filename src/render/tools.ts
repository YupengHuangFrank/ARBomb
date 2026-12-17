// Tool models built from primitives (SPEC 11.5). Sized for a card anchor (1 unit = card width).
import * as THREE from 'three';
import type { Tool } from '../game/types';

const std = (color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.3, ...extra });

export function buildTool(tool: Tool): THREE.Group {
  const g = new THREE.Group();
  const add = (m: THREE.Mesh) => { g.add(m); return m; };
  switch (tool) {
    case 'Fuse': {
      const body = add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 24), std(0xf1c40f)));
      body.rotation.z = Math.PI / 2;
      for (const x of [-0.22, 0.22]) {
        const cap = add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 24), std(0xb0b6bc, { metalness: 0.9 })));
        cap.rotation.z = Math.PI / 2; cap.position.x = x;
      }
      break;
    }
    case 'Magnet': {
      const u = add(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.06, 14, 32, Math.PI), std(0xe63946)));
      u.rotation.z = Math.PI;
      for (const x of [-0.16, 0.16]) {
        const tip = add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 16), std(0x9aa3ab, { metalness: 0.9 })));
        tip.position.set(x, 0.05, 0);
      }
      break;
    }
    case 'Torch': {
      const body = add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.32, 20), std(0x1d3557)));
      body.position.y = -0.08;
      const head = add(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.14, 20, 1, true), std(0x888888, { side: THREE.DoubleSide })));
      head.rotation.x = Math.PI; head.position.y = 0.15;
      const lens = add(new THREE.Mesh(new THREE.CircleGeometry(0.115, 24), new THREE.MeshBasicMaterial({ color: 0xfff1a0, toneMapped: false })));
      lens.rotation.x = -Math.PI / 2; lens.position.y = 0.22;
      break;
    }
    case 'Key': {
      const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 12, 28), std(0xc9a227, { metalness: 0.8 })));
      ring.position.x = -0.16;
      const shaft = add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.03), std(0xc9a227, { metalness: 0.8 })));
      shaft.position.x = 0.07;
      for (const x of [0.12, 0.19]) {
        const tooth = add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.03), std(0xc9a227, { metalness: 0.8 })));
        tooth.position.set(x, -0.05, 0);
      }
      break;
    }
    case 'Scanner': {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.08), std(0x2a9d8f)));
      const line = add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.01),
        new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff2020, emissiveIntensity: 2 })));
      line.position.z = 0.045;
      break;
    }
    case 'Cutter': {
      for (const a of [0.6, -0.6]) {
        const blade = add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.03), std(a > 0 ? 0xcccccc : 0xe63946, { metalness: 0.7 })));
        blade.rotation.z = a;
      }
      const pivot = add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 16), std(0x222222)));
      pivot.rotation.x = Math.PI / 2;
      break;
    }
  }
  return g;
}

/** Feedback holder for a card anchor: the tool model, a grey version and a red X. */
export class ToolFeedback {
  group = new THREE.Group();
  private model: THREE.Group;
  private cross: THREE.Group;
  private until = 0;
  private ok = true;

  constructor(readonly tool: Tool) {
    this.model = buildTool(tool);
    this.model.position.z = 0.25;
    this.model.rotation.x = Math.PI / 2; // stand the model up off the card
    this.group.add(this.model);
    this.cross = new THREE.Group();
    const xm = new THREE.MeshBasicMaterial({ color: 0xff2020, toneMapped: false });
    for (const a of [Math.PI / 4, -Math.PI / 4]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.02), xm);
      b.rotation.z = a; this.cross.add(b);
    }
    this.cross.position.z = 0.02;
    this.group.add(this.cross);
    this.group.visible = false;
  }

  show(ok: boolean, nowMs: number) {
    this.ok = ok;
    this.until = nowMs + (ok ? 1500 : 1000);
    this.model.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (!m || !('color' in m)) return;
      m.userData.orig ??= m.color.getHex();
      m.color.setHex(ok ? m.userData.orig : 0x777777);
    });
  }

  update(nowMs: number) {
    const on = nowMs < this.until;
    this.group.visible = on;
    this.cross.visible = on && !this.ok;
    if (on) this.model.rotation.y += 0.04;
  }
}
