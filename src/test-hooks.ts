// SPEC 26.2: window.__game (only with ?test=1).
import type { Game } from './app/game';
import type { Action } from './game/engine';
import type { Glyph, ModuleId, RingColor, Tool } from './game/types';

type ActInput = Action | { t: 'gyroHold'; ring: RingColor } | string;

function toAction(a: ActInput, arg?: unknown): Action {
  if (typeof a === 'string') {
    switch (a) {
      case 'cutWire': return { t: 'cutWire', pos: Number(arg) };
      case 'pressKey': return { t: 'pressKey', glyph: arg as Glyph };
      case 'dialSet': return { t: 'dialSet', value: Number(arg) };
      case 'send': return { t: 'send' };
      case 'gyroStart': return { t: 'gyroStart' };
      case 'gyroHold': return { t: 'gyroStepDone', ring: arg as RingColor };
      case 'presentTool': return { t: 'presentTool', tool: arg as Tool };
      default: throw new Error(`unknown action ${a}`);
    }
  }
  if (a.t === 'gyroHold') return { t: 'gyroStepDone', ring: a.ring };
  return a as Action;
}

export function installTestHooks(getGame: () => Game | null, armFromSetup: () => void) {
  const g = () => { const x = getGame(); if (!x) throw new Error('no game running (tap Arm first)'); return x; };
  (window as unknown as { __game: unknown }).__game = {
    state: () => getGame()?.snapshot() ?? { phase: 'setup' },
    answers: () => g().answers,
    arm: armFromSetup,
    start: () => g().start(),
    act: (moduleId: ModuleId, action: ActInput, arg?: unknown) => g().handleAction(moduleId, toAction(action, arg)),
    setTime: (ms: number) => g().setTime(ms),
    debugScreenPoint: (m: ModuleId, id?: string) => g().screenPoint(m, id),
    holdCard: (tool: Tool, held: boolean) => g().simHoldCard(tool, held),
  };
}
