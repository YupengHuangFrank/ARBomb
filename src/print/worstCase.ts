// Longest possible manual text, for layout tests only: every wire column gets the longest conditions and
// actions in every language, and the twist box the two longest twists. Not a valid rule set (never
// played); a manual that fits this fits every game code.
import { CLASSIC_RULES } from '../game/classic';
import type { Round, RuleSet, Twist, WireRule } from '../game/types';

const longest: WireRule = {
  checks: [
    { conds: [{ t: 'moreThan', a: 'yellow', b: 'white' }, { t: 'serialNoVowel' }], action: { t: 'secondOf', c: 'yellow' } },
    { conds: [{ t: 'moreThan', a: 'yellow', b: 'black' }, { t: 'serialNoVowel' }], action: { t: 'secondOf', c: 'yellow' } },
  ],
  otherwise: { t: 'lastNot', c: 'yellow' },
};

export const WORST_RULES: RuleSet = {
  ...CLASSIC_RULES,
  code: 'WORST-00',
  wires: { 3: longest, 4: longest, 5: longest },
  pulse: { ...CLASSIC_RULES.pulse, k: 4, add: 20 },
};

export const WORST_TWISTS: Record<Round, Twist | null> = { 1: null, 2: 'SWAP_LIGHTS', 3: 'COUNT_FROM_RIGHT' };
