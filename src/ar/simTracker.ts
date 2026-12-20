// SPEC 23 ?sim=1: virtual plate on a grey table, OrbitControls, keyboard controls.
// L toggles plate lost; arrows tilt the virtual phone (20°/s); 1–6 hold tool cards Fuse..Cutter in view.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TOOLS, type Team, type Tool } from '../game/types';
import type { Tracker } from './tracker';

const TILT_RATE = (20 * Math.PI) / 180;
const MAX_TILT = (45 * Math.PI) / 180;

export class SimTracker implements Tracker {
  readonly mode = 'sim' as const;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  bombRoot = new THREE.Group();
  private plate = new THREE.Group();     // plate frame: x right, y back, z up
  private controls: OrbitControls;
  private lost = false;
  private keys = new Set<string>();
  private tilt = { x: 0, y: 0 };         // virtual phone tilt: x = top edge down (ArrowUp), y = right edge down (ArrowRight)
  private last = performance.now();
  private cards = new Map<Tool, THREE.Group>();
  private held = new Set<Tool>();

  constructor(private container: HTMLElement, team: Team) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.01, 20);
    this.camera.position.set(0, 0.85, 0.8);
    this.scene.background = new THREE.Color(0x2a2d31);
    const table = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ color: 0x777b80, roughness: 0.95 }));
    table.rotation.x = -Math.PI / 2;
    table.position.y = -0.002;
    this.scene.add(table);
    this.scene.add(this.plate);
    const tex = new THREE.TextureLoader().load(`./targets/compile/plate-${team.toLowerCase()}.png`);
    tex.colorSpace = THREE.SRGBColorSpace;
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.75), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    this.plate.add(paper);
    this.bombRoot.matrixAutoUpdate = false;
    this.scene.add(this.bombRoot);
    // Tool cards lie to the right of the plate while their key is held (1 unit = card width = 0.25 plate units).
    TOOLS.forEach((t, i) => {
      const g = new THREE.Group();
      const ct = new THREE.TextureLoader().load(`./targets/compile/card-${t.toLowerCase()}.png`);
      ct.colorSpace = THREE.SRGBColorSpace;
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1.4), new THREE.MeshStandardMaterial({ map: ct })));
      g.scale.setScalar(0.25);
      g.position.set(0.68, 0.2 - (i % 3) * 0.2, 0.01);
      g.visible = false;
      this.plate.add(g);
      this.cards.set(t, g);
    });
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.05, 0);
    this.controls.enableDamping = true;
    this.controls.update();
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKey);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  private onKey = (e: KeyboardEvent) => {
    const down = e.type === 'keydown';
    if (e.target instanceof HTMLInputElement) return;
    if (down && (e.key === 'l' || e.key === 'L') && !e.repeat) this.lost = !this.lost;
    if (e.key.startsWith('Arrow')) { e.preventDefault(); if (down) this.keys.add(e.key); else this.keys.delete(e.key); }
    const n = Number(e.key);
    if (n >= 1 && n <= 6) { const t = TOOLS[n - 1]; if (down) this.held.add(t); else this.held.delete(t); }
  };

  private resize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // Keep the whole plate (half-width ~0.6) in frame, also on a narrow portrait screen.
    const halfFov = ((this.camera.fov / 2) * Math.PI) / 180;
    const d = Math.max(1.17, 0.62 / (Math.tan(halfFov) * this.camera.aspect));
    const target = this.controls?.target ?? new THREE.Vector3(0, 0.05, 0);
    const dir = new THREE.Vector3(0, 0.85, 0.8).normalize();
    this.camera.position.copy(target).addScaledVector(dir, d);
    this.controls?.update();
  };

  /** Called every frame by the game before rendering. */
  update() {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const k = this.keys;
    const step = TILT_RATE * dt;
    if (k.has('ArrowUp')) this.tilt.x = Math.min(MAX_TILT, this.tilt.x + step);
    if (k.has('ArrowDown')) this.tilt.x = Math.max(-MAX_TILT, this.tilt.x - step);
    if (k.has('ArrowRight')) this.tilt.y = Math.min(MAX_TILT, this.tilt.y + step);
    if (k.has('ArrowLeft')) this.tilt.y = Math.max(-MAX_TILT, this.tilt.y - step);
    // Plate frame → world: z-up to y-up. The plate stays flat; the arrows tilt the virtual phone (gravityCamera).
    this.plate.rotation.set(0, 0, 0);
    this.plate.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    this.plate.updateMatrixWorld(true);
    this.bombRoot.matrix.copy(this.plate.matrixWorld);
    this.bombRoot.matrixWorldNeedsUpdate = true;
    for (const [t, g] of this.cards) g.visible = this.held.has(t);
    this.controls.update();
  }

  get plateVisible() { return !this.lost; }
  setLost(v: boolean) { this.lost = v; }
  cardVisible(t: Tool) { return this.held.has(t); }
  setCardHeld(t: Tool, held: boolean) { if (held) this.held.add(t); else this.held.delete(t); }
  cardGroup(t: Tool) { return this.cards.get(t) ?? null; }
  /**
   * Gravity in the camera frame: world down seen from the orbit camera, then the virtual phone tilt. The phone turns
   * by −x about its own x axis (top edge away, i.e. down) and +y about its y axis (right edge down); gravity in the
   * phone frame turns the other way.
   */
  gravityCamera() {
    this.camera.updateMatrixWorld();
    const camQ = this.camera.getWorldQuaternion(new THREE.Quaternion());
    const phone = new THREE.Quaternion().setFromEuler(new THREE.Euler(-this.tilt.x, this.tilt.y, 0, 'XYZ'));
    return new THREE.Vector3(0, -1, 0).applyQuaternion(camQ.invert()).applyQuaternion(phone.invert());
  }
  async start() {}
  stop() {
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKey);
    window.removeEventListener('resize', this.resize);
    this.renderer.setAnimationLoop(null);
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
  debugInfo() {
    return { plate: !this.lost, tiltDeg: [this.tilt.x, this.tilt.y].map((v) => Math.round((v * 180) / Math.PI)), cards: [...this.held] };
  }
}
