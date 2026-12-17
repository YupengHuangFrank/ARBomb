// Optional Blender casing (SPEC 30): loads models/bomb.glb made by blender/build_bomb.py.
// The .glb is standard glTF (metres, Y-up). We rotate it +90° about X back to bomb space
// (Z-up, +Y = back) and scale metres to plate units. Anchors come back as fresh, unparented
// Object3Ds whose position is in bomb space (identity rotation, unit scale).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { CasingOverride } from './bombView';

export const METRES_PER_PLATE_UNIT = 0.254;

/** Every anchor bomb.glb must provide; a model missing any of them is rejected (procedural fallback). */
export const ANCHOR_NAMES: readonly string[] = [
  ...[0, 1, 2, 3, 4, 5].map((i) => `SlotAnchor_${i}`),
  'SerialAnchor',
  ...(['L', 'R'] as const).flatMap((s) => [0, 1, 2].map((i) => `BatteryAnchor_${s}_${i}`)),
  'IndicatorAnchor_ICE',
  'IndicatorAnchor_VOX',
];

/** glTF (Y-up, metres) position -> bomb space (Z-up, plate units). Pure; mirrors the scene transform below. */
export function gltfToBomb([x, y, z]: readonly [number, number, number]): [number, number, number] {
  const k = 1 / METRES_PER_PLATE_UNIT;
  return [x * k, -z * k, y * k];
}

export async function loadCasing(url = './models/bomb.glb'): Promise<CasingOverride | null> {
  try {
    const gltf = await new GLTFLoader().loadAsync(url);
    const model = gltf.scene;
    model.rotation.x = Math.PI / 2;
    model.scale.setScalar(1 / METRES_PER_PLATE_UNIT);
    model.updateMatrixWorld(true);

    const mesh = model.getObjectByName('Casing');
    if (!mesh) return null;

    const anchors = new Map<string, THREE.Object3D>();
    for (const name of ANCHOR_NAMES) {
      const node = model.getObjectByName(name);
      if (!node) return null;
      const a = new THREE.Object3D();
      a.name = name;
      node.getWorldPosition(a.position); // model has no parent, so world = bomb space
      anchors.set(name, a);
      node.removeFromParent();
    }

    const casing = new THREE.Group();
    casing.name = 'CasingGLB';
    casing.add(model);
    return { casing, anchors };
  } catch {
    return null;
  }
}
