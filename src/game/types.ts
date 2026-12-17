// Shared game types. Pure data, no behaviour.

export type Team = 'A' | 'B';
export type Round = 1 | 2 | 3;
export type ModuleId = 'wires' | 'keypad' | 'pulse' | 'gyro' | 'toollock';
export const MODULE_IDS: readonly ModuleId[] = ['wires', 'keypad', 'pulse', 'gyro', 'toollock'];
export const MODULE_NAMES: Record<ModuleId, string> = {
  wires: 'Wires', keypad: 'Glyph keypad', pulse: 'Pulse light', gyro: 'Gyro level', toollock: 'Tool lock',
};

export type WireColor = 'red' | 'blue' | 'yellow' | 'white' | 'black';
export const WIRE_COLORS: readonly WireColor[] = ['red', 'blue', 'yellow', 'white', 'black'];

export type Indicator = 'ICE' | 'VOX';
export const INDICATORS: readonly Indicator[] = ['ICE', 'VOX'];

export type Glyph =
  | 'Waves' | 'Comb' | 'Fork' | 'Crown' | 'Spiral' | 'Anchor'
  | 'Ladder' | 'Kite' | 'Bowtie' | 'Star' | 'Eye' | 'Moon';
export const GLYPHS: readonly Glyph[] = [
  'Waves', 'Comb', 'Fork', 'Crown', 'Spiral', 'Anchor', 'Ladder', 'Kite', 'Bowtie', 'Star', 'Eye', 'Moon',
];

export type PulseColor = 'red' | 'blue' | 'white';
export const PULSE_COLORS: readonly PulseColor[] = ['red', 'blue', 'white'];
export type PulseSeq = readonly [PulseColor, PulseColor, PulseColor];

export type RingColor = 'blue' | 'yellow' | 'red';
export const RING_COLORS: readonly RingColor[] = ['blue', 'yellow', 'red'];

export type LockIcon = 'bolt' | 'drop' | 'eye';
export const LOCK_ICONS: readonly LockIcon[] = ['bolt', 'drop', 'eye'];
export type Tool = 'Fuse' | 'Magnet' | 'Torch' | 'Key' | 'Scanner' | 'Cutter';
export const TOOLS: readonly Tool[] = ['Fuse', 'Magnet', 'Torch', 'Key', 'Scanner', 'Cutter'];

export type Twist = 'COUNT_FROM_RIGHT' | 'SWAP_LIGHTS' | 'BATTERY_DRAIN' | 'REVERSE_KEYPAD';

// ---------- Edgework ----------
export interface Edgework {
  serial: string;                       // 6 chars, last is a digit
  batteries: { left: number; right: number };
  lit: Record<Indicator, boolean>;
}
/** Edgework as the rules see it (after twists). */
export interface EffectiveEdgework {
  serial: string;
  batteries: number;
  lit: Record<Indicator, boolean>;
}

// ---------- Wires rules ----------
export type Cond =
  | { t: 'hasColor'; c: WireColor }
  | { t: 'exactly'; c: WireColor; k: 1 | 2 }
  | { t: 'noColor'; c: WireColor }
  | { t: 'firstIs'; c: WireColor }
  | { t: 'lastIs'; c: WireColor }
  | { t: 'firstLastSame' }
  | { t: 'moreThan'; a: WireColor; b: WireColor }
  | { t: 'serialEven' } | { t: 'serialOdd' }
  | { t: 'serialVowel' } | { t: 'serialNoVowel' }
  | { t: 'batteriesAtLeast'; k: 1 | 2 | 3 }
  | { t: 'lit'; L: Indicator } | { t: 'unlit'; L: Indicator };

export type WireAction =
  | { t: 'pos'; k: number }
  | { t: 'last' }
  | { t: 'firstOf'; c: WireColor }
  | { t: 'lastOf'; c: WireColor }
  | { t: 'secondOf'; c: WireColor }
  | { t: 'lastNot'; c: WireColor };

export interface WireCheck { conds: Cond[]; action: WireAction }
export interface WireRule { checks: [WireCheck, WireCheck]; otherwise: WireAction }
export type WireCount = 3 | 4 | 5;
export type WiresRules = Record<WireCount, WireRule>;

// ---------- Other rules ----------
export interface KeypadRules { numbers: Record<Glyph, number>; reverseIf: Indicator }
export interface PulseRules { table: { seq: PulseSeq; freq: number }[]; k: 2 | 3 | 4; add: 10 | 15 | 20 }
export interface GyroStep { ring: RingColor; holdSec: number }
export type GyroBucket = 'low' | 'mid' | 'high'; // 0–1, 2–3, 4 batteries
export type GyroRules = Record<GyroBucket, GyroStep[]>;
export interface ToolLockRules { column: Indicator; grid: Record<LockIcon, { lit: Tool; unlit: Tool }> }

export interface RuleSet {
  code: string;
  wires: WiresRules;
  keypad: KeypadRules;
  pulse: PulseRules;
  gyro: GyroRules;
  toollock: ToolLockRules;
}

// ---------- Bomb ----------
export type SlotContent = ModuleId | 'timer' | 'blank';
export interface Bomb {
  code: string;
  team: Team;
  round: Round;
  attempt: number;
  edgework: Edgework;
  modules: ModuleId[];                 // canonical order (MODULE_IDS order)
  slots: SlotContent[];                // length 6
  wires?: WireColor[];
  keypad?: Glyph[];                    // 4 glyphs in grid order: top-left, top-right, bottom-left, bottom-right
  pulse?: PulseSeq;
  gyro?: { offsetDeg: number; order: RingColor[] }; // ring i sits at offsetDeg + 120*i
  toollock?: LockIcon;
}

export interface Answers {
  wires?: number;            // 1-based displayed position
  keypad?: Glyph[];          // press order
  pulse?: number;            // hundredths
  gyro?: GyroStep[];
  toollock?: Tool;
}
