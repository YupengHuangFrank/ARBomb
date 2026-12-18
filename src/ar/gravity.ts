// SPEC section 17: gravity from DeviceMotion, sign calibration, fallback.
import * as THREE from 'three';

/** Snap an orientation angle (degrees, any sign) to 0, 90, 180 or 270. */
export function normAngle(deg: number): 0 | 90 | 180 | 270 {
  return ((((Math.round(deg / 90) * 90) % 360) + 360) % 360) as 0 | 90 | 180 | 270;
}

/**
 * Current screen orientation angle: `screen.orientation.angle`, else the older `window.orientation`
 * (iOS before 16.4; it reports −90 for 270). 90 = phone turned counter-clockwise (top edge to the left).
 */
export function screenAngle(): 0 | 90 | 180 | 270 {
  if (typeof window === 'undefined') return 0;
  const so = typeof screen !== 'undefined' ? screen.orientation : undefined;
  if (so && typeof so.angle === 'number') return normAngle(so.angle);
  const wo = (window as unknown as { orientation?: number }).orientation;
  return normAngle(typeof wo === 'number' ? wo : 0);
}

/**
 * DeviceMotion reports in the device's natural (portrait) frame; the camera image, and so MindAR's camera frame,
 * is shown upright on the screen. The screen frame is the device frame turned by −angle about z, so a vector's
 * components turn by +angle: (x, y) → (x·cos − y·sin, x·sin + y·cos). z is unchanged.
 */
export function deviceToScreen(v: THREE.Vector3, angleDeg: number): THREE.Vector3 {
  switch (normAngle(angleDeg)) {
    case 90: return new THREE.Vector3(-v.y, v.x, v.z);
    case 180: return new THREE.Vector3(-v.x, -v.y, v.z);
    case 270: return new THREE.Vector3(v.y, -v.x, v.z);
    default: return v.clone();
  }
}

export class Gravity {
  sign: 1 | -1 = 1;
  calibration: 'pending' | 'ok' | 'inverted' | 'uncertain' = 'pending';
  private a: THREE.Vector3 | null = null;
  private lastEvent = 0;
  private calSum = 0;
  private calN = 0;
  private listening = false;

  /** `angle` gives the screen orientation angle at the time of reading (injectable for tests). */
  constructor(private angle: () => number = screenAngle) {}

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

  /** The last sample turned into the camera (= screen) frame for the current orientation, unit length. */
  private aCamera(): THREE.Vector3 | null {
    if (!this.a || !this.hasData) return null;
    return deviceToScreen(this.a, this.angle()).normalize();
  }

  /**
   * Gravity direction in camera space: g_c = −s · a / |a|, with a turned from the device frame into the screen
   * frame first, so portrait, landscape and upside-down all work.
   */
  gCamera(): THREE.Vector3 | null {
    return this.aCamera()?.multiplyScalar(-this.sign) ?? null;
  }

  /**
   * Feed one calibration sample: dot(n_c, g_c) computed with s = +1. A dot product is unchanged when both vectors
   * turn together, so rotating the phone does not invalidate the sign (it is a property of the browser).
   */
  addCalibration(nCam: THREE.Vector3) {
    const a = this.aCamera();
    if (!a) return;
    const g = a.multiplyScalar(-1);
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
