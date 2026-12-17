// The round engine: phase, strikes, module progress, solve/strike rules (SPEC 9, 11, 14, 21, 22).
// Pure: callers pass `now` (integer ms) to every call.
import { DIAL_MAX, DIAL_MIN, DIAL_STEP } from './modules/others';
import { remainingMs, wholeSeconds } from './timer';
import type { Answers, Bomb, Glyph, ModuleId, RingColor, Tool } from './types';

export type Phase = 'ready' | 'playing' | 'defused' | 'exploded';
export type EndReason = 'strikes' | 'time' | 'abort';
export const REASON_TEXT: Record<EndReason, string> = { strikes: 'Third strike', time: 'Time ran out', abort: 'Aborted' };

export interface Progress {
  wires: { cut: number[] };
  keypad: { pressed: Glyph[] };
  pulse: { dial: number };
  gyro: { started: boolean; step: number };
}

export interface Finished {
  phase: 'defused' | 'exploded';
  reason?: EndReason;
  at: number;            // timestamp of the end
  remainingMs: number;
  score: number;
}

/** What sessionStorage keeps (SPEC 21). */
export interface RoundRecord {
  startedAt: number | null;
  strikeTimes: number[];
  solved: Partial<Record<ModuleId, boolean>>;
  moduleProgress: Progress;
  finished?: Finished;
}

export type Action =
  | { t: 'cutWire'; pos: number }
  | { t: 'pressKey'; glyph: Glyph }
  | { t: 'dialSet'; value: number }
  | { t: 'dialStep'; dir: 1 | -1 }
  | { t: 'send' }
  | { t: 'gyroStart' }
  | { t: 'gyroStepDone'; ring: RingColor }
  | { t: 'gyroOffDish' }
  | { t: 'presentTool'; tool: Tool };

export type GameEvent =
  | { t: 'strike'; module: ModuleId | null; count: number }
  | { t: 'solve'; module: ModuleId }
  | { t: 'wireCut'; pos: number; correct: boolean }
  | { t: 'key'; glyph: Glyph; ok: boolean }
  | { t: 'dial'; value: number }
  | { t: 'gyroStarted' }
  | { t: 'gyroStep'; step: number }
  | { t: 'tool'; tool: Tool; ok: boolean }
  | { t: 'started' }
  | { t: 'defused'; score: number }
  | { t: 'exploded'; reason: EndReason };

export const ACTION_MODULE: Record<Action['t'], ModuleId> = {
  cutWire: 'wires', pressKey: 'keypad', dialSet: 'pulse', dialStep: 'pulse', send: 'pulse',
  gyroStart: 'gyro', gyroStepDone: 'gyro', gyroOffDish: 'gyro', presentTool: 'toollock',
};

export const emptyProgress = (): Progress => ({
  wires: { cut: [] }, keypad: { pressed: [] }, pulse: { dial: DIAL_MIN }, gyro: { started: false, step: 0 },
});

export const freshRecord = (): RoundRecord => ({ startedAt: null, strikeTimes: [], solved: {}, moduleProgress: emptyProgress() });

export class RoundEngine {
  rec: RoundRecord;

  constructor(readonly bomb: Bomb, readonly answers: Answers, record?: RoundRecord) {
    this.rec = record ? structuredClone(record) : freshRecord();
  }

  get phase(): Phase {
    if (this.rec.finished) return this.rec.finished.phase;
    return this.rec.startedAt === null ? 'ready' : 'playing';
  }
  get strikes() { return this.rec.strikeTimes.length; }
  get progress() { return this.rec.moduleProgress; }
  isSolved(m: ModuleId) { return !!this.rec.solved[m]; }
  get reason(): EndReason | undefined { return this.rec.finished?.reason; }

  remaining(now: number): number {
    if (this.rec.finished) return this.rec.finished.remainingMs;
    if (this.rec.startedAt === null) return 300_000;
    return remainingMs(this.rec.startedAt, this.rec.strikeTimes, now);
  }

  /** START (idempotent). */
  start(now: number): GameEvent[] {
    if (this.phase !== 'ready') return [];
    this.rec.startedAt = now;
    return [{ t: 'started' }];
  }

  /** Timer check; run every frame before input (SPEC 22). */
  tick(now: number): GameEvent[] {
    if (this.phase !== 'playing') return [];
    if (this.remaining(now) <= 0) return this.explode('time', now);
    return [];
  }

  abort(now: number): GameEvent[] {
    if (this.phase !== 'playing' && this.phase !== 'ready') return [];
    if (this.rec.startedAt === null) this.rec.startedAt = now;
    return this.explode('abort', now);
  }

  act(a: Action, now: number): GameEvent[] {
    const ev = this.tick(now);
    if (this.phase !== 'playing') return ev;
    const m = ACTION_MODULE[a.t];
    if (!this.bomb.modules.includes(m) || this.isSolved(m)) return ev;
    const P = this.rec.moduleProgress;
    switch (a.t) {
      case 'cutWire': {
        const n = this.bomb.wires!.length;
        if (a.pos < 1 || a.pos > n || P.wires.cut.includes(a.pos)) return ev;
        P.wires.cut.push(a.pos);
        const ok = a.pos === this.answers.wires;
        ev.push({ t: 'wireCut', pos: a.pos, correct: ok });
        ev.push(...(ok ? this.solve('wires', now) : this.strike('wires', now)));
        break;
      }
      case 'pressKey': {
        const order = this.answers.keypad!;
        if (!this.bomb.keypad!.includes(a.glyph) || P.keypad.pressed.includes(a.glyph)) return ev;
        const ok = order[P.keypad.pressed.length] === a.glyph;
        ev.push({ t: 'key', glyph: a.glyph, ok });
        if (ok) {
          P.keypad.pressed.push(a.glyph);
          if (P.keypad.pressed.length === order.length) ev.push(...this.solve('keypad', now));
        } else ev.push(...this.strike('keypad', now));
        break;
      }
      case 'dialSet': case 'dialStep': {
        const target = a.t === 'dialSet' ? a.value : P.pulse.dial + a.dir * DIAL_STEP;
        const v = Math.min(DIAL_MAX, Math.max(DIAL_MIN, Math.round(target / DIAL_STEP) * DIAL_STEP));
        if (v !== P.pulse.dial) { P.pulse.dial = v; ev.push({ t: 'dial', value: v }); }
        break;
      }
      case 'send':
        ev.push(...(P.pulse.dial === this.answers.pulse ? this.solve('pulse', now) : this.strike('pulse', now)));
        break;
      case 'gyroStart':
        if (!P.gyro.started) { P.gyro.started = true; ev.push({ t: 'gyroStarted' }); }
        break;
      case 'gyroStepDone': {
        const steps = this.answers.gyro!;
        if (!P.gyro.started || steps[P.gyro.step]?.ring !== a.ring) return ev;
        P.gyro.step++;
        ev.push({ t: 'gyroStep', step: P.gyro.step });
        if (P.gyro.step >= steps.length) ev.push(...this.solve('gyro', now));
        break;
      }
      case 'gyroOffDish':
        if (P.gyro.started) ev.push(...this.strike('gyro', now));
        break;
      case 'presentTool': {
        const ok = a.tool === this.answers.toollock;
        ev.push({ t: 'tool', tool: a.tool, ok });
        ev.push(...(ok ? this.solve('toollock', now) : this.strike('toollock', now)));
        break;
      }
    }
    return ev;
  }

  /** Current gyro step (or null when not started/solved). */
  gyroStep() {
    const g = this.rec.moduleProgress.gyro;
    if (!g.started || this.isSolved('gyro')) return null;
    return this.answers.gyro?.[g.step] ?? null;
  }

  private strike(module: ModuleId | null, now: number): GameEvent[] {
    this.rec.strikeTimes.push(now);
    const ev: GameEvent[] = [{ t: 'strike', module, count: this.strikes }];
    if (this.strikes >= 3) ev.push(...this.explode('strikes', now));
    return ev;
  }

  private solve(module: ModuleId, now: number): GameEvent[] {
    this.rec.solved[module] = true;
    const ev: GameEvent[] = [{ t: 'solve', module }];
    if (this.bomb.modules.every((m) => this.rec.solved[m])) {
      const rem = this.remaining(now);
      const score = wholeSeconds(rem);
      this.rec.finished = { phase: 'defused', at: now, remainingMs: rem, score };
      ev.push({ t: 'defused', score });
    }
    return ev;
  }

  private explode(reason: EndReason, now: number): GameEvent[] {
    const rem = Math.max(0, this.rec.startedAt === null ? 300_000 : remainingMs(this.rec.startedAt, this.rec.strikeTimes, now));
    this.rec.finished = { phase: 'exploded', reason, at: now, remainingMs: rem, score: 0 };
    return [{ t: 'exploded', reason }];
  }
}
