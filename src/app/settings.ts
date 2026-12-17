// SPEC 21: localStorage settings and sessionStorage round records (all wrapped in try/catch).
import type { RoundRecord } from '../game/engine';
import type { Round, Team } from '../game/types';

export interface Settings { code: string; team: Team; round: Round; colourTags: boolean; sound: boolean }
const KEY = 'arbomb:settings';
const DEFAULTS: Settings = { code: 'CLASSIC-00', team: 'A', round: 1, colourTags: false, sound: true };

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch { /* storage blocked */ }
  return { ...DEFAULTS };
}

export function saveSettings(s: Settings) {
  // Only the SPEC 21 fields (callers may pass GameOptions, which also carry attempt and URL flags).
  const { code, team, round, colourTags, sound } = s;
  try { localStorage.setItem(KEY, JSON.stringify({ code, team, round, colourTags, sound })); } catch { /* ignore */ }
}

export const roundKey = (code: string, team: Team, round: Round, attempt: number) => `round:${code}:${team}:${round}:${attempt}`;

export function loadRecord(key: string): RoundRecord | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as RoundRecord) : null;
  } catch { return null; }
}

export function saveRecord(key: string, rec: RoundRecord) {
  try { sessionStorage.setItem(key, JSON.stringify(rec)); } catch { /* ignore */ }
}

const attemptKey = (code: string, team: Team, round: Round) => `attempt:${code}:${team}:${round}`;
export function loadAttempt(code: string, team: Team, round: Round): number {
  try { return Math.max(1, Number(sessionStorage.getItem(attemptKey(code, team, round))) || 1); } catch { return 1; }
}
export function saveAttempt(code: string, team: Team, round: Round, attempt: number) {
  try { sessionStorage.setItem(attemptKey(code, team, round), String(attempt)); } catch { /* ignore */ }
}
