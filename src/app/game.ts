// The game controller: app state machine (SPEC 14), frame loop, input (18), tracking loss (16.3),
// gravity (17), tool cards (11.5), effects (19.5), audio (20), persistence (21).
import * as THREE from 'three';
import { Gravity, screenAngle } from '../ar/gravity';
import type { Tracker } from '../ar/tracker';
import { TrackerError } from '../ar/tracker';
import { Synth } from '../audio/synth';
import { setupRound } from '../game/bomb';
import { ACTION_MODULE, RoundEngine, type Action, type GameEvent } from '../game/engine';
import { GyroSim, phoneTilt, type Vec2, type Vec3 } from '../game/gyro';
import { ringCentres } from '../game/modules/others';
import { formatClock } from '../game/timer';
import { TOOLS, type Answers, type Bomb, type ModuleId, type Round, type Team, type Tool } from '../game/types';
import { BombView, type CasingOverride } from '../render/bombView';
import type { ViewCtx } from '../render/modules';
import { ToolFeedback } from '../render/tools';
import { CardPresenter } from './cards';
import { fx } from './effects';
import { Hud, showError } from './hud';
import { loadRecord, roundKey, saveAttempt, saveRecord, saveSettings, type Settings } from './settings';
import { isTap, pickNearest } from './tap';
import { APP, TRACKER_ERROR, tr } from '../i18n/app';
import { MODULE } from '../i18n/glossary';
import type { Lang } from '../i18n/lang';

export type AppPhase = 'arming' | 'scanning' | 'ready' | 'playing' | 'defused' | 'exploded' | 'end' | 'error';

export interface GameOptions extends Settings { attempt: number; sim: boolean; test: boolean; debug: boolean; lang: Lang }

const CALIBRATION_MS = 2000;
const ABORT_HOLD_MS = 2000;
const REPEAT_DELAY = 400;
const REPEAT_MS = 125; // 8 steps per second

export class Game {
  phase: AppPhase = 'arming';
  tracker: Tracker | null = null;
  engine!: RoundEngine;
  view: BombView | null = null;
  bomb!: Bomb;
  answers!: Answers;
  private key = '';
  private hud: Hud;
  private stage: HTMLElement;
  private synth = new Synth();
  private gravity: Gravity | null = null;
  private gyro: GyroSim | null = null;
  private gyroFallback = false;                    // camera tilt mode (SPEC 17.8)
  private gyroStartG: THREE.Vector3 | null = null; // −n_c captured at START: the level pose in camera tilt mode
  private gyroBase: THREE.Vector3 | null = null;   // gravity (camera frame) when the phone was level (SPEC 17.4)
  private gyroBaseSign = 1;
  private gyroBaseAngle = 0;
  private gyroStartedAt = 0;
  private cards = new CardPresenter();
  private feedback = new Map<Tool, ToolFeedback>();
  private clockOffset = 0;
  private lastFrame = performance.now();
  private lastTickSlot = -1;
  private scanSince = 0;
  private plateFoundAt = -1;
  private calibrated = false;
  private wasLost = false;
  private endTimer: number | null = null;
  private wakeLock: { release(): Promise<void> } | null = null;
  private pointer: { id: number; x: number; y: number; t: number; repeat: number | null; repeated: boolean } | null = null;
  private abortStart = -1;
  private exited = false;
  private casing: CasingOverride | null = null;
  private fps = 0;
  private tilt: Vec2 = [0, 0];
  debugEl: HTMLElement | null = null;

  constructor(private root: HTMLElement, public opts: GameOptions, private onExit: () => void) {
    this.stage = document.createElement('div');
    this.stage.className = 'stage';
    root.appendChild(this.stage);
    this.hud = new Hud(root, opts.lang);
    this.synth.muted = !opts.sound;
    this.hud.setMuted(!opts.sound);
    // Every tap re-resumes audio: iOS suspends ("interrupts") the AudioContext after the phone is locked.
    this.hud.muteBtn.addEventListener('click', () => { this.synth.resume(); this.toggleMute(); });
    this.hud.startBtn.addEventListener('click', () => { this.synth.resume(); this.start(); });
    this.bindAbort();
    this.newRound();
  }

  // ---------- clock ----------
  now() { return Date.now() + this.clockOffset; }
  setTime(msElapsed: number) {
    const s = this.engine.rec.startedAt;
    if (s === null) return;
    this.clockOffset = s + msElapsed - Date.now();
  }

  // ---------- round setup ----------
  private newRound() {
    const { code, team, round, attempt } = this.opts;
    const s = setupRound(code, team, round, attempt);
    this.bomb = s.bomb;
    this.answers = s.answers;
    this.key = roundKey(code, team, round, attempt);
    this.engine = new RoundEngine(s.bomb, s.answers, loadRecord(this.key) ?? undefined);
    this.clockOffset = 0;
    this.gyro = this.bomb.gyro ? new GyroSim(ringCentres(this.bomb.gyro)) : null;
    this.gyroFallback = false;
    this.gyroStartG = null;
    this.gyroBase = null;
    this.plateFoundAt = -1;
    this.calibrated = false;
    this.gravity?.resetCalibration();
    this.cards = new CardPresenter();
    this.hud.setLabel(round, team, attempt);
    this.hud.setReady(round, this.bomb.modules.length, team);
    this.hud.setScanHint(team, false);
    if (this.view) { this.view.root.removeFromParent(); this.view.dispose(); this.view = null; }
    if (this.tracker) this.buildView();
  }

  private buildView() {
    this.view = new BombView(this.bomb, { colourTags: this.opts.colourTags, override: this.casing, lang: this.opts.lang });
    this.tracker!.bombRoot.add(this.view.root);
  }

  /** Has this round already ended (or run out of time while the page was closed)? */
  private finishedOnOpen(): boolean {
    this.engine.tick(this.now());
    if (this.engine.rec.finished) { saveRecord(this.key, this.engine.rec); return true; }
    return false;
  }

  // ---------- arming (inside the Arm tap's user gesture) ----------
  async arm() {
    this.synth.resume();
    let motionPermission: Promise<string> | null = null;
    if (!this.opts.sim) {
      // Synchronous, before any await: iOS only allows this inside the user gesture (SPEC 14.2).
      motionPermission = Gravity.requestPermission(); // not awaited before the camera starts
      this.gravity = new Gravity();
    }
    if (this.finishedOnOpen()) { this.phase = 'end'; this.showEnd(); return; }
    this.phase = 'arming';
    this.hud.setVisible({ message: tr(APP.startingCamera, this.opts.lang) });
    try {
      if (this.opts.sim) {
        const { SimTracker } = await import('../ar/simTracker');
        this.tracker = new SimTracker(this.stage, this.opts.team);
      } else {
        const { MindARTracker } = await import('../ar/mindarTracker');
        this.tracker = new MindARTracker(this.stage, this.opts.team);
      }
      // Optional Blender casing (SPEC 30); falls back to procedural geometry.
      const glb = Object.values(import.meta.glob<{ loadCasing: () => Promise<CasingOverride | null> }>('../render/glbCasing.ts'))[0];
      const casingP = glb ? glb().then((m) => m.loadCasing()).catch(() => null) : Promise.resolve(null);
      await this.tracker.start();
      this.casing = await casingP;
    } catch (e) {
      this.phase = 'error';
      this.hud.setVisible({});
      const msg = tr(e instanceof TrackerError ? TRACKER_ERROR[e.kind] : APP.cameraGeneric, this.opts.lang);
      const reload = !(e instanceof TrackerError) || e.kind !== 'insecure';
      showError(this.root, msg, reload, () => this.exit(), this.opts.lang);
      console.error(e);
      return;
    }
    void motionPermission?.then(() => this.gravity?.listen());
    if (!motionPermission) this.gravity?.listen();
    const sc = this.tracker.scene;
    const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.0);
    const dir = new THREE.DirectionalLight(0xffffff, 1.2);
    dir.position.set(0.5, 1, 1);
    sc.add(hemi, dir);
    for (const t of TOOLS) {
      const g = this.tracker.cardGroup(t);
      if (!g) continue;
      const f = new ToolFeedback(t);
      g.add(f.group);
      this.feedback.set(t, f);
    }
    this.buildView();
    // Listen on the stage, not the canvas: MindAR stacks its CSS3DRenderer <div> on top of the canvas.
    this.bindPointer(this.stage);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.phase = 'scanning';
    this.scanSince = performance.now();
    this.tracker.renderer.setAnimationLoop(() => this.frame());
  }

  // ---------- START ----------
  start() {
    if (this.phase !== 'ready') return; // idempotent
    this.process(this.engine.start(this.now()));
    this.enterPlaying();
  }

  private enterPlaying() {
    this.phase = 'playing';
    this.requestWakeLock();
  }

  // ---------- the one action path (taps and __game.act) ----------
  handleAction(module: ModuleId, action: Action) {
    if (ACTION_MODULE[action.t] !== module) return;
    if (this.phase !== 'playing') return;
    const now = this.now();
    if (action.t === 'gyroStart' && this.gyro && !this.engine.progress.gyro.started) {
      this.gyro.resetBubble();
      this.gyroStartedAt = performance.now();
      // The phone pose at START counts as level (SPEC 17.4). −n_c is kept for camera tilt mode (17.8).
      this.gyroStartG = new THREE.Vector3(0, 0, -1).applyMatrix4(this.rotation()).normalize();
      this.gyroBase = null;
    }
    if (action.t === 'gyroStepDone' && this.gyro) this.gyro.holdSec = 0;
    this.process(this.engine.act(action, now));
  }

  private process(events: GameEvent[]) {
    if (!events.length) return;
    const ctx = this.viewCtx(0);
    for (const ev of events) {
      this.view?.onEvent(ev, ctx);
      switch (ev.t) {
        case 'strike': this.synth.strike(); fx.strike(); break;
        case 'solve': this.synth.solve(); break;
        case 'tool': this.feedback.get(ev.tool)?.show(ev.ok, performance.now()); break;
        case 'defused':
          this.phase = 'defused';
          this.synth.defused();
          fx.defused();
          this.scheduleEnd(1200);
          break;
        case 'exploded':
          this.phase = 'exploded';
          this.synth.explosion();
          fx.exploded(this.stage);
          this.scheduleEnd(1500);
          break;
      }
    }
    saveRecord(this.key, this.engine.rec);
  }

  private scheduleEnd(ms: number) {
    this.releaseWakeLock();
    if (this.endTimer) clearTimeout(this.endTimer);
    this.endTimer = window.setTimeout(() => { this.endTimer = null; this.phase = 'end'; this.showEnd(); }, ms);
  }

  private showEnd() {
    const f = this.engine.rec.finished!;
    this.hud.setVisible({ end: true });
    this.hud.showEnd(
      { result: f.phase, reason: f.reason, score: f.score, strikes: this.engine.strikes, at: f.at, round: this.opts.round, team: this.opts.team, attempt: this.opts.attempt },
      {
        next: () => this.changeRound((this.opts.round + 1) as Round, 1),
        retry: () => this.changeRound(this.opts.round, this.opts.attempt + 1),
        setup: () => this.exit(),
      },
    );
  }

  private changeRound(round: Round, attempt: number) {
    this.opts.round = round;
    this.opts.attempt = attempt;
    saveSettings(this.opts);
    saveAttempt(this.opts.code, this.opts.team, round, attempt);
    this.newRound();
    if (this.finishedOnOpen()) { this.phase = 'end'; this.showEnd(); return; }
    if (!this.tracker) { void this.arm(); return; }
    this.phase = 'scanning';
    this.scanSince = performance.now();
  }

  exit() {
    this.tracker?.renderer.setAnimationLoop(null);
    this.tracker?.stop();
    this.gravity?.stop();
    this.gravity = null; // a motion permission answered after exit must not start listening
    this.exited = true;
    this.synth.close(); // one AudioContext per game; iOS caps how many a page may open
    this.releaseWakeLock();
    document.removeEventListener('visibilitychange', this.onVisibility);
    if (this.endTimer) clearTimeout(this.endTimer);
    if (this.pointer?.repeat) clearTimeout(this.pointer.repeat);
    this.pointer = null;
    this.abortStart = -1;
    this.hud.destroy();
    this.stage.remove();
    this.debugEl?.remove();
    this.onExit();
  }

  // ---------- frame loop ----------
  private frame() {
    const t = performance.now();
    const dt = Math.min(0.1, (t - this.lastFrame) / 1000);
    this.fps = this.fps * 0.9 + (dt > 0 ? 1 / dt : 0) * 0.1;
    this.lastFrame = t;
    const tr = this.tracker!;
    (tr as { update?: () => void }).update?.();
    const now = this.now();
    // Timer check runs before input processing (SPEC 22).
    this.process(this.engine.tick(now));

    const plate = tr.plateVisible;
    if (this.phase === 'scanning' && plate) {
      if (this.plateFoundAt < 0) this.plateFoundAt = t;
      this.phase = this.engine.phase === 'playing' ? 'playing' : 'ready';
      if (this.phase === 'playing') this.enterPlaying();
    } else if (this.phase === 'ready' && !plate) {
      this.phase = 'scanning';
      this.scanSince = t;
    }
    const lost = this.phase === 'playing' && !plate;
    if (lost && !this.wasLost) this.view?.setFocus(null);
    this.wasLost = lost;

    this.calibrate(t, plate);
    if (this.phase === 'playing' && !lost) this.updateGyro(dt);
    this.updateCards(now);

    if (this.view) {
      this.view.root.visible = this.phase !== 'scanning' && this.phase !== 'arming';
      if (this.phase === 'end' && this.engine.rec.finished?.phase === 'exploded') this.view.root.visible = false;
      const rem = this.engine.remaining(now);
      const urgent = this.phase === 'playing' && rem <= 30_000;
      const blinkOn = !urgent || Math.floor(t / 250) % 2 === 0;
      this.view.update(this.viewCtx(dt), formatClock(rem), blinkOn);
      this.hud.setClock(formatClock(rem), blinkOn, urgent);
      this.hud.setStrikes(this.engine.strikes);
      if (this.phase === 'playing') this.ticks(rem);
    }
    for (const f of this.feedback.values()) f.update(t);
    this.updateHud(t, lost);
    this.updateAbort(t);
    this.updateDebug();
    tr.renderer.render(tr.scene, tr.camera);
  }

  private viewCtx(dt: number): ViewCtx {
    return {
      engine: this.engine, nowMs: performance.now(), dt, gyro: this.gyro,
      gyroFallback: this.gyroFallback, colourTags: this.opts.colourTags,
    };
  }

  private ticks(rem: number) {
    const slot = rem <= 30_000 ? Math.floor(rem / 500) + 100000 : Math.floor(rem / 1000);
    if (slot !== this.lastTickSlot) { if (this.lastTickSlot !== -1) this.synth.tick(); this.lastTickSlot = slot; }
  }

  private rotation(): THREE.Matrix4 {
    // Plate rotation in the camera frame (SPEC 17.3). bombRoot sits directly in the scene and matrixWorld lags until
    // the next render, so use bombRoot.matrix. The MindAR camera stays at the origin; the sim camera orbits.
    const cam = this.tracker!.camera;
    cam.updateMatrixWorld();
    const m = cam.matrixWorldInverse.clone().multiply(this.tracker!.bombRoot.matrix);
    const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3();
    m.extractBasis(x, y, z);
    return new THREE.Matrix4().makeBasis(x.normalize(), y.normalize(), z.normalize());
  }

  private calibrate(t: number, plate: boolean) {
    if (!this.gravity || this.calibrated || this.plateFoundAt < 0) return;
    if (t - this.plateFoundAt < CALIBRATION_MS) {
      if (plate) this.gravity.addCalibration(new THREE.Vector3(0, 0, 1).applyMatrix4(this.rotation()).normalize());
    } else {
      this.gravity.finishCalibration(this.opts.debug);
      this.calibrated = true;
    }
  }

  private updateGyro(dt: number) {
    const step = this.engine.gyroStep();
    if (!this.gyro || !this.engine.progress.gyro.started || this.engine.isSolved('gyro')) return;
    const R = this.rotation();
    const minusNormal = () => new THREE.Vector3(0, 0, -1).applyMatrix4(R).normalize();
    let g: THREE.Vector3 | null = this.tracker!.gravityCamera() ?? this.gravity?.gCamera() ?? null;
    // No motion data within 1 s of START → camera tilt mode: the plate (assumed flat) stands in for gravity.
    if (!g && !this.gyroFallback && performance.now() - this.gyroStartedAt > 1000) {
      this.gyroFallback = true;
      this.gyroBase = this.gyroStartG ?? minusNormal();
    }
    if (this.gyroFallback) g = minusNormal();
    if (!g) return;
    const sign = this.gravity?.sign ?? 1;
    const angle = screenAngle();
    // Level = the pose at START. A sign flip from late calibration turns the base too; a screen rotation re-zeroes.
    if (this.gyroBase && !this.gyroFallback && sign !== this.gyroBaseSign) this.gyroBase.negate();
    if (!this.gyroBase || angle !== this.gyroBaseAngle) this.gyroBase = g.clone();
    this.gyroBaseSign = sign;
    this.gyroBaseAngle = angle;
    const v3 = (v: THREE.Vector3): Vec3 => [v.x, v.y, v.z];
    const px = new THREE.Vector3(1, 0, 0).applyMatrix4(R), py = new THREE.Vector3(0, 1, 0).applyMatrix4(R);
    this.tilt = phoneTilt(v3(this.gyroBase), v3(g), v3(px), v3(py));
    const ev = this.gyro.update(dt, this.tilt, step);
    if (ev.offDish) this.handleAction('gyro', { t: 'gyroOffDish' });
    if (ev.stepDone && step) this.handleAction('gyro', { t: 'gyroStepDone', ring: step.ring });
  }


  private updateCards(now: number) {
    const armed = this.phase === 'playing' && this.bomb.modules.includes('toollock') && !this.engine.isSolved('toollock');
    const presented = this.cards.update(now, (t) => this.tracker!.cardVisible(t), armed);
    for (const tool of presented) this.handleAction('toollock', { t: 'presentTool', tool });
  }

  private updateHud(t: number, lost: boolean) {
    const p = this.phase;
    if (p === 'end' || p === 'error' || p === 'arming') return;
    const scanning = p === 'scanning';
    if (scanning) this.hud.setScanHint(this.opts.team, t - this.scanSince > 20_000);
    this.hud.setVisible({
      bars: p === 'playing' || p === 'ready' || p === 'defused' || p === 'exploded',
      scan: scanning, ready: p === 'ready', lost,
    });
    let status = '';
    const pending = this.cards.pending(this.now(), p === 'playing' && this.bomb.modules.includes('toollock') && !this.engine.isSolved('toollock'));
    const L = this.opts.lang;
    if (lost) status = tr(APP.plateLost, L);
    else if (pending) status = tr(APP.toolHold, L);
    else if (this.view?.focused) status = tr(APP.moduleCloser, L, { module: MODULE[this.view.focused][L] });
    else if (p === 'playing') status = tr(APP.tapModule, L);
    this.hud.setStatus(status);
  }

  // ---------- input (SPEC 18) ----------
  private bindPointer(el: HTMLElement) {
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', (e) => {
      this.synth.resume();
      if (this.pointer) return;
      this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), repeat: null, repeated: false };
      const target = this.nearestInteractive(e.clientX, e.clientY);
      if (target?.repeat && this.canAct()) {
        const p = this.pointer;
        p.repeat = window.setTimeout(() => {
          const fire = () => {
            if (!this.pointer || this.pointer !== p || !this.canAct()) return;
            p.repeated = true;
            const a = target.action();
            if (a) this.handleAction(target.module, a);
            p.repeat = window.setTimeout(fire, REPEAT_MS);
          };
          fire();
        }, REPEAT_DELAY);
      }
    });
    const end = (e: PointerEvent, cancel: boolean) => {
      const p = this.pointer;
      if (!p || p.id !== e.pointerId) return;
      this.pointer = null;
      if (p.repeat) clearTimeout(p.repeat);
      if (cancel || p.repeated) return;
      if (isTap(p.t, performance.now(), e.clientX - p.x, e.clientY - p.y)) this.onTap(e.clientX, e.clientY);
    };
    el.addEventListener('pointerup', (e) => end(e, false));
    el.addEventListener('pointercancel', (e) => end(e, true));
  }

  private canAct() { return this.phase === 'playing' && !!this.tracker?.plateVisible; }

  private nearestInteractive(x: number, y: number) {
    const v = this.view;
    if (!v?.focused || !this.tracker) return null;
    const rect = this.tracker.renderer.domElement.getBoundingClientRect();
    const cam = this.tracker.camera;
    const tmp = new THREE.Vector3();
    const items = v.interactivesOf(v.focused);
    const pts = items.map((it, i) => {
      it.anchor.getWorldPosition(tmp).project(cam);
      return { id: i, x: rect.left + ((tmp.x + 1) / 2) * rect.width, y: rect.top + ((1 - tmp.y) / 2) * rect.height };
    });
    const i = pickNearest(pts, x, y);
    return i === null ? null : items[i];
  }

  private onTap(x: number, y: number) {
    if (!this.canAct() || !this.view || !this.tracker) return;
    const near = this.nearestInteractive(x, y);
    if (near) {
      const a = near.action();
      if (a) this.handleAction(near.module, a);
      return;
    }
    const rect = this.tracker.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.tracker.camera);
    this.tracker.bombRoot.updateMatrixWorld(true);
    const hit = this.view.hitModule(ray);
    if (hit !== this.view.focused) this.view.setFocus(hit);
  }

  private bindAbort() {
    const b = this.hud.abortBtn;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.abortStart = performance.now(); });
    const stop = () => { this.abortStart = -1; this.hud.setAbortProgress(0); };
    b.addEventListener('pointerup', stop);
    b.addEventListener('pointerleave', stop);
    b.addEventListener('pointercancel', stop);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private updateAbort(t: number) {
    if (this.abortStart < 0) return;
    const p = (t - this.abortStart) / ABORT_HOLD_MS;
    this.hud.setAbortProgress(Math.min(1, p));
    if (p >= 1) {
      this.abortStart = -1;
      this.hud.setAbortProgress(0);
      this.process(this.engine.abort(this.now()));
    }
  }

  toggleMute() {
    this.synth.muted = !this.synth.muted;
    this.opts.sound = !this.synth.muted;
    this.hud.setMuted(this.synth.muted);
    saveSettings(this.opts);
  }

  // ---------- wake lock, visibility ----------
  private async requestWakeLock() {
    try {
      const wl = (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock;
      if (wl && !this.wakeLock) this.wakeLock = await wl.request('screen');
      if (this.exited || this.phase !== 'playing') this.releaseWakeLock(); // ended while the request was pending
    } catch { /* ignore */ }
  }

  private releaseWakeLock() {
    void this.wakeLock?.release().catch(() => undefined);
    this.wakeLock = null;
  }

  private onVisibility = () => {
    if (document.visibilityState !== 'visible') return;
    this.wakeLock = null;
    if (this.phase === 'playing') void this.requestWakeLock();
    this.process(this.engine.tick(this.now())); // explode immediately if time is up
  };

  // ---------- test hooks & debug ----------
  snapshot() {
    const f = this.engine.rec.finished;
    const mods: Record<string, { solved: boolean }> = {};
    for (const m of this.bomb.modules) mods[m] = { solved: this.engine.isSolved(m) };
    return {
      phase: this.phase,
      result: f?.phase ?? null,
      reason: f?.reason ?? null,
      reasonText: f?.reason ? { strikes: 'Third strike', time: 'Time ran out', abort: 'Aborted' }[f.reason] : null,
      score: f?.score ?? null,
      remainingMs: this.engine.remaining(this.now()),
      strikes: this.engine.strikes,
      modules: mods,
      focused: this.view?.focused ?? null,
      code: this.opts.code, team: this.opts.team as Team, round: this.opts.round, attempt: this.opts.attempt,
      tracking: {
        plate: !!this.tracker?.plateVisible,
        cards: Object.fromEntries(TOOLS.map((t) => [t, !!this.tracker?.cardVisible(t)])) as Record<Tool, boolean>,
      },
      gyro: this.gyro ? { p: this.gyro.bubble.p, tilt: this.tilt, step: this.engine.progress.gyro.step } : null,
      calibration: this.gravity ? { sign: this.gravity.sign, state: this.gravity.calibration } : null,
    };
  }

  private updateDebug() {
    if (!this.debugEl) return;
    const s = this.snapshot();
    this.debugEl.textContent = [
      `fps ${this.fps.toFixed(0)}  phase ${s.phase}`,
      `tracking ${JSON.stringify(this.tracker?.debugInfo())}`,
      `calibration ${JSON.stringify(s.calibration)} tilt ${this.tilt.map((v) => v.toFixed(2)).join(', ')}`,
      `answers ${JSON.stringify(this.answers)}`,
      `serial ${this.bomb.edgework.serial} batteries ${this.bomb.edgework.batteries.left}+${this.bomb.edgework.batteries.right} lit ${JSON.stringify(this.bomb.edgework.lit)}`,
    ].join('\n');
  }

  /** Test helper: screen position (CSS px) of a module's centre or one of its interactive elements. */
  screenPoint(module: ModuleId, interactiveId?: string): { x: number; y: number } | null {
    const v = this.view?.modules.get(module);
    if (!v || !this.tracker) return null;
    const obj = interactiveId ? v.interactives.find((i) => i.id === interactiveId)?.anchor : v.group;
    if (!obj) return null;
    this.tracker.bombRoot.updateMatrixWorld(true);
    const p = obj.getWorldPosition(new THREE.Vector3()).project(this.tracker.camera);
    const r = this.tracker.renderer.domElement.getBoundingClientRect();
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
  }

  /** Sim helper for tests and keyboard: hold or release a tool card. */
  simHoldCard(tool: Tool, held: boolean) {
    (this.tracker as unknown as { setCardHeld?: (t: Tool, h: boolean) => void }).setCardHeld?.(tool, held);
  }
}
