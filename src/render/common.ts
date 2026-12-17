// Shared materials, sizes and helpers for the bomb renderer (SPEC 19).
import * as THREE from 'three';
import type { Action } from '../game/engine';
import type { ModuleId } from '../game/types';

export const DIM = {
  casing: { x: 0.84, y: 0.56, z: 0.14, r: 0.02 },
  slotCols: [-0.27, 0, 0.27],
  slotRows: [0.13, -0.13], // back, front
  slot: { x: 0.25, y: 0.23, raise: 0.006 },
};

export const COLORS = {
  casing: 0x3a3f44, plate: 0x5a6168, indicatorLit: 0xffc83d, ledGreen: 0x3ddc84, strikeRed: 0xff3b30,
  wire: { red: 0xe53935, blue: 0x1e63d6, yellow: 0xffd400, white: 0xf5f5f5, black: 0x1a1a1a } as Record<string, number>,
  lamp: { red: 0xff3030, blue: 0x3070ff, white: 0xffffff } as Record<string, number>,
  ring: { blue: 0x1e63d6, yellow: 0xffd400, red: 0xe53935 } as Record<string, number>,
};

export const mat = {
  casing: () => new THREE.MeshStandardMaterial({ color: COLORS.casing, metalness: 0.6, roughness: 0.5 }),
  plate: () => new THREE.MeshStandardMaterial({ color: COLORS.plate, metalness: 0.5, roughness: 0.55 }),
  dark: () => new THREE.MeshStandardMaterial({ color: 0x22262a, metalness: 0.4, roughness: 0.6 }),
  metal: () => new THREE.MeshStandardMaterial({ color: 0x9aa3ab, metalness: 0.8, roughness: 0.35 }),
  black: () => new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.4 }),
};

/** Slot centre (top of the slot plate) in bomb space. */
export function slotPosition(slot: number): THREE.Vector3 {
  return new THREE.Vector3(DIM.slotCols[slot % 3], DIM.slotRows[slot < 3 ? 0 : 1], DIM.casing.z + DIM.slot.raise);
}

/** Orient an object (built facing +Z with +Y up) so its face points `normal` with `up` as its up. */
export function orient(obj: THREE.Object3D, right: THREE.Vector3, up: THREE.Vector3, normal: THREE.Vector3) {
  obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, normal));
}

/** Something on a module the Defuser can act on (SPEC 18). */
export interface Interactive {
  id: string;
  module: ModuleId;
  anchor: THREE.Object3D;      // its world position is projected to screen for tap targeting
  action: () => Action | null;
  repeat?: boolean;            // dial arrows: hold to repeat
}

export function led(radius = 0.008): THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial> {
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x1c1f22, emissive: 0x000000, roughness: 0.3 }),
  );
}

export function setLed(m: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>, color: number | null) {
  if (color === null) { m.material.color.setHex(0x1c1f22); m.material.emissive.setHex(0); m.material.emissiveIntensity = 0; }
  else { m.material.color.setHex(color); m.material.emissive.setHex(color); m.material.emissiveIntensity = 1.6; }
}

export function box(w: number, h: number, d: number, material: THREE.Material | THREE.Material[]) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
}

/** A flat textured label facing +Z. */
export function label(tex: THREE.Texture, w: number, h: number, emissive = false) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    emissive ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }),
  );
  return m;
}
