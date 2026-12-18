// SPEC 16: MindAR wrapper. bombRoot follows the plate anchor and keeps its last pose when lost.
import * as THREE from 'three';
import { MindARThree, type MindARAnchor } from '../../vendor/mind-ar/mindar-image-three.prod.js';
import { TOOLS, type Team, type Tool } from '../game/types';
import { screenAngle } from './gravity';
import { TrackerError, WEBGL_OK, type Tracker } from './tracker';

const CARD_INDEX = (t: Tool) => 2 + TOOLS.indexOf(t);

export class MindARTracker implements Tracker {
  readonly mode = 'ar' as const;
  bombRoot = new THREE.Group();
  private mind!: MindARThree;
  private plateAnchor!: MindARAnchor;
  private cardAnchors = new Map<Tool, MindARAnchor>();
  private _plate = false;
  private blobUrl: string | null = null;
  private refitTimers: number[] = [];

  constructor(private container: HTMLElement, private team: Team) {
    this.bombRoot.matrixAutoUpdate = false;
  }

  get scene() { return this.mind.scene; }
  get camera() { return this.mind.camera; }
  get renderer() { return this.mind.renderer; }
  get plateVisible() { return this._plate; }

  async start() {
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    if (!window.isSecureContext && !local) throw new TrackerError('insecure', 'The camera needs a secure (https) link.');
    if (!WEBGL_OK()) throw new TrackerError('no-webgl', "This browser can't show 3D. Try Chrome or Safari.");
    if (!navigator.mediaDevices?.getUserMedia) throw new TrackerError('camera-failed', 'This browser has no camera access. Try Chrome or Safari.');
    // Load targets first so a missing file gets a clear message.
    let buf: ArrayBuffer;
    try {
      const res = await fetch('./targets/targets.mind');
      if (!res.ok) throw new Error(String(res.status));
      buf = await res.arrayBuffer();
      if (buf.byteLength < 1000) throw new Error('too small');
    } catch {
      throw new TrackerError('targets-missing', 'Game files are missing. Reload, or rebuild targets.');
    }
    this.blobUrl = URL.createObjectURL(new Blob([buf]));
    // Ask for the camera ourselves so a denial gives a clear error (MindAR swallows it).
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      s.getTracks().forEach((t) => t.stop());
    } catch (e) {
      const name = (e as DOMException)?.name;
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        throw new TrackerError('camera-denied', 'Camera is blocked. Allow it for this site in your browser settings, then reload.');
      }
      throw new TrackerError('camera-failed', 'The camera could not start. Close other apps using it, then reload.');
    }
    this.mind = new MindARThree({
      container: this.container, imageTargetSrc: this.blobUrl, maxTrack: 2,
      uiLoading: 'no', uiScanning: 'no', uiError: 'no',
      filterMinCF: 0.001, filterBeta: 1000, warmupTolerance: 5, missTolerance: 5,
    });
    this.mind.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.mind.scene.add(this.bombRoot);
    // Our own plate only; the rival plate index gets no anchor.
    this.plateAnchor = this.mind.addAnchor(this.team === 'A' ? 0 : 1);
    this.plateAnchor.onTargetUpdate = () => {
      this._plate = this.plateAnchor.visible;
      if (this._plate) {
        this.bombRoot.matrix.copy(this.plateAnchor.group.matrix);
        this.bombRoot.matrixWorldNeedsUpdate = true;
      }
    };
    this.plateAnchor.onTargetLost = () => { this._plate = false; };
    for (const t of TOOLS) this.cardAnchors.set(t, this.mind.addAnchor(CARD_INDEX(t)));
    try {
      await this.mind.start();
    } catch {
      throw new TrackerError('camera-failed', 'The camera could not start. Close other apps using it, then reload.');
    }
    // Rotation (portrait <-> landscape). Phones rotate the camera stream to match the screen, so the video's own
    // size flips; MindAR handles a flipped frame (it turns it back for its fixed-size tracker and turns the pose
    // by 90°), but only after resize() has copied the new video size into the element's width/height attributes,
    // and it only calls resize() on window "resize". The stream flips some time after the window does, and iOS
    // reports the new window size late, so refit on every signal and again a little later.
    window.addEventListener('resize', this.onViewportChange);
    window.addEventListener('orientationchange', this.onViewportChange);
    screen.orientation?.addEventListener?.('change', this.onViewportChange);
    this.mind.video?.addEventListener('resize', this.onVideoResize);
  }

  private refit = () => {
    try { if (this.mind?.video) this.mind.resize(); } catch { /* not started or already stopped */ }
  };

  private onViewportChange = () => {
    for (const t of this.refitTimers) clearTimeout(t);
    this.refitTimers = [0, 150, 400, 1000].map((ms) => window.setTimeout(this.refit, ms));
  };

  /** The camera frames changed size (the stream rotated): refit at once, or the tracker reads squashed frames. */
  private onVideoResize = () => { this.refit(); this.onViewportChange(); };

  cardVisible(t: Tool) { return !!this.cardAnchors.get(t)?.visible; }
  cardGroup(t: Tool) { return this.cardAnchors.get(t)?.group ?? null; }
  gravityWorld() { return null; }

  stop() {
    window.removeEventListener('resize', this.onViewportChange);
    window.removeEventListener('orientationchange', this.onViewportChange);
    screen.orientation?.removeEventListener?.('change', this.onViewportChange);
    this.mind?.video?.removeEventListener('resize', this.onVideoResize);
    for (const t of this.refitTimers) clearTimeout(t);
    this.refitTimers = [];
    try { this.mind?.renderer.setAnimationLoop(null); this.mind?.stop(); } catch { /* already stopped */ }
    if (this.mind) {
      // MindAR never removes its window resize listener; with no video its resize() returns early.
      this.mind.video = undefined;
      // Free the WebGL context so "Back to setup" → Arm cycles don't pile up contexts (iOS caps them).
      try { this.mind.renderer.dispose(); this.mind.renderer.forceContextLoss(); } catch { /* ignore */ }
    }
    this.mind?.renderer.domElement.remove();
    if (this.blobUrl) URL.revokeObjectURL(this.blobUrl);
    this.container.innerHTML = '';
  }

  debugInfo() {
    const v = this.mind?.video;
    return {
      plate: this._plate, cards: TOOLS.filter((t) => this.cardVisible(t)),
      video: v ? `${v.videoWidth}x${v.videoHeight}` : null, angle: screenAngle(),
    };
  }
}
