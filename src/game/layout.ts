// SPEC section 10.2. Slots: 0 back-left, 1 back-centre, 2 back-right, 3 front-left, 4 front-centre, 5 front-right.
import { pick, shuffle, type Rng } from './rng';
import type { ModuleId, SlotContent } from './types';

export function genLayout(r: Rng, modules: readonly ModuleId[]): SlotContent[] {
  const slots: SlotContent[] = ['blank', 'blank', 'blank', 'blank', 'timer', 'blank'];
  let free = [0, 1, 2, 3, 5];
  if (modules.includes('pulse')) {
    const p = pick(r, [2, 5]);
    slots[p] = 'pulse';
    free = free.filter((s) => s !== p);
  }
  const order = shuffle(r, free);
  modules.filter((m) => m !== 'pulse').forEach((m, i) => { slots[order[i]] = m; });
  return slots;
}
