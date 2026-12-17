// SPEC section 17: gravity from DeviceMotion, sign calibration, fallback.
import * as THREE from 'three';

export class Gravity {
  sign: 1 | -1 = 1;
  calibration: 'pending' | 'ok' | 'inverted' | 'uncertain' = 'pending';
  private a: THREE.Vector3 | null = null;
  private lastEvent = 0;
  private calSum = 0;
  private calN = 0;
  private listening = false;

  private onMotion = (e: DeviceMotionEvent) => {
    const g = e.accelerationIncludingGravity;
    if (!g || g.x == null || g.y == null || g.z == null) return;
    const v = new THREE.Vector3(g.x, g.y, g.z);
    const L = v.length();
    if (L < 4 || L > 16) return;
    this.a = v;
    this.lastEvent = performance.now();
  };

  /** iOS needs a permission call inside the user gesture; do not await it before starting the camera. */
  static requestPermission(): Promise<string> | null {
    const D = (window as unknown as { DeviceMotionEvent?: { requestPermission?: () => Promise<string> } }).DeviceMotionEvent;
    if (D && typeof D.requestPermission === 'function') {
      try { return D.requestPermission().catch(() => 'denied'); } catch { return Promise.resolve('denied'); }
    }
    return null;
  }

  listen() {
    if (this.listening) return;
    this.listening = true;
    window.addEventListener('devicemotion', this.onMotion);
  }

  stop() { window.removeEventListener('devicemotion', this.onMotion); this.listening = false; }

  /** Seconds since the last valid sample (Infinity if never). */
  get age(): number { return this.a ? (performance.now() - this.lastEvent) / 1000 : Infinity; }
  get hasData(): boolean { return this.age < 1; }

  /** Gravity direction in camera space: g_c = −s · a / |a|. Device frame = camera frame in portrait. */
  gCamera(): THREE.Vector3 | null {
    if (!this.a || !this.hasData) return null;
    return this.a.clone().normalize().multiplyScalar(-this.sign);
  }

  /** Feed one calibration sample: dot(n_c, g_c) computed with s = +1. */
  addCalibration(nCam: THREE.Vector3) {
    if (!this.a || !this.hasData) return;
    const g = this.a.clone().normalize().multiplyScalar(-1);
    this.calSum += nCam.dot(g);
    this.calN++;
  }

  finishCalibration(debug: boolean) {
    if (this.calN === 0) { this.calibration = 'uncertain'; return; }
    const mean = this.calSum / this.calN;
    if (mean > 0.5) { this.sign = -1; this.calibration = 'inverted'; }
    else if (mean < -0.5) { this.sign = 1; this.calibration = 'ok'; }
    else { this.sign = 1; this.calibration = 'uncertain'; if (debug) console.log('[gyro] calibration uncertain', mean); }
  }

  resetCalibration() { this.calSum = 0; this.calN = 0; this.calibration = 'pending'; }
}

/** Rotation part of a matrix with each basis column normalised. */
export function rotationOf(m: THREE.Matrix4): THREE.Matrix4 {
  const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3();
  m.extractBasis(x, y, z);
  return new THREE.Matrix4().makeBasis(x.normalize(), y.normalize(), z.normalize());
}

/** Gravity in plate space: g_p = Rᵀ · g. */
export function gravityInPlate(plateMatrix: THREE.Matrix4, g: THREE.Vector3): THREE.Vector3 {
  const R = rotationOf(plateMatrix);
  return g.clone().applyMatrix4(R.transpose());
}

/** Plate normal in camera/world space: n = R · (0, 0, 1). */
export function plateNormal(plateMatrix: THREE.Matrix4): THREE.Vector3 {
  return new THREE.Vector3(0, 0, 1).applyMatrix4(rotationOf(plateMatrix)).normalize();
}
