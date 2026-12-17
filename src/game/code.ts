// SPEC section 8: game code, check word.
import { pick, rngFor } from './rng';
import { CHECK_WORDS, CODE_WORDS } from './words';

export const CLASSIC = 'CLASSIC-00';
const CODE_RE = /^[A-Z]{3,8}-[0-9]{2}$/;
export const CODE_HINT = 'Codes look like FROST-27';

/** Normalise user input. Returns the code, or null if it is not valid. */
export function normaliseCode(input: string): string | null {
  let s = input.trim().toUpperCase();
  if (/^[A-Z]{3,8}[0-9]{2}$/.test(s)) s = `${s.slice(0, -2)}-${s.slice(-2)}`;
  return CODE_RE.test(s) ? s : null;
}

export const isClassic = (code: string) => code === CLASSIC;

export function checkWord(code: string): string {
  return pick(rngFor(`${code}|check`), CHECK_WORDS);
}

/**
 * New game night code from caller-supplied random integers (the app passes
 * crypto.getRandomValues output; game logic never touches crypto or Math.random).
 */
export function newGameCode(randomWord: number, randomDigits: number): string {
  const word = CODE_WORDS[randomWord % CODE_WORDS.length];
  const digits = String(randomDigits % 100).padStart(2, '0');
  return `${word}-${digits}`; // a CODE_WORDS word is never CLASSIC, so never CLASSIC-00
}
