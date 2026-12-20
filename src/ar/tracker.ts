// Common interface for the real (MindAR) and simulated trackers.
import type * as THREE from 'three';
import type { Tool } from '../game/types';

export class TrackerError extends Error {
  constructor(readonly kind: 'insecure' | 'camera-denied' | 'no-webgl' | 'no-camera' | 'targets-missing' | 'camera-failed', message: string) {
    super(message);
  }
}

export interface Tracker {
  readonly mode: 'ar' | 'sim';
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  /** In the scene, matrixAutoUpdate = false; holds the last known plate pose (SPEC 16.3). */
  bombRoot: THREE.Group;
  /** Plate tracked right now. */
  readonly plateVisible: boolean;
  cardVisible(tool: Tool): boolean;
  /** Group that follows a card (for presentation feedback), or null. */
  cardGroup(tool: Tool): THREE.Group | null;
  /** Exact gravity direction in the camera frame, including the virtual phone tilt (sim only); null in AR (use DeviceMotion). */
  gravityCamera(): THREE.Vector3 | null;
  start(): Promise<void>;
  stop(): void;
  debugInfo(): Record<string, unknown>;
}

export const WEBGL_OK = (): boolean => {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
};
