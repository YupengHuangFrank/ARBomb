// SPEC section 9.1: module sets per round (shared by both teams).
import { pick, rngFor, shuffle } from './rng';
import { MODULE_IDS, type ModuleId, type Round } from './types';

const canonical = (ms: ModuleId[]) => MODULE_IDS.filter((m) => ms.includes(m));

export function moduleSet(code: string, round: Round): ModuleId[] {
  const r = rngFor(`${code}|modules|${round}`);
  if (round === 1) return canonical(['wires', 'keypad', pick(r, ['pulse', 'gyro', 'toollock'] as ModuleId[])]);
  if (round === 2) return canonical(['wires', ...shuffle(r, ['keypad', 'pulse', 'gyro', 'toollock'] as ModuleId[]).slice(0, 3)]);
  return [...MODULE_IDS];
}
