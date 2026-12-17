// SPEC section 10: bomb generation. Pure and deterministic.
import { effectiveEdgework, genBatteries, genIndicators, genSerial } from './edgework';
import { genLayout } from './layout';
import {
  genGyro, genKeypad, genPulse, genToolLock, gyroAnswer, keypadAnswer, pulseAnswer, toolLockAnswer,
} from './modules/others';
import { genWires, wiresAnswer } from './modules/wires';
import { rngFor } from './rng';
import { moduleSet } from './rounds';
import { generateRules } from './rules';
import { twistsFor } from './twists';
import type { Answers, Bomb, ModuleId, Round, RuleSet, Team, Twist } from './types';

export function generateBomb(
  code: string, team: Team, round: Round, attempt: number, ruleSet: RuleSet, modules: readonly ModuleId[],
): Bomb {
  const k = (c: string) => rngFor(`${code}|bomb|${team}|${round}|${attempt}|${c}`);
  const has = (m: ModuleId) => modules.includes(m);
  const bomb: Bomb = {
    code, team, round, attempt,
    edgework: { serial: genSerial(k('serial')), batteries: genBatteries(k('batteries')), lit: genIndicators(k('indicators')) },
    modules: [...modules],
    slots: genLayout(k('layout'), modules),
  };
  if (has('wires')) bomb.wires = genWires(k('wires'));
  if (has('keypad')) bomb.keypad = genKeypad(k('keypad'));
  if (has('pulse')) bomb.pulse = genPulse(k('pulse'), ruleSet.pulse);
  if (has('gyro')) bomb.gyro = genGyro(k('gyro'));
  if (has('toollock')) bomb.toollock = genToolLock(k('toollock'));
  return bomb;
}

export function computeAnswers(bomb: Bomb, rules: RuleSet, twist: Twist | null): Answers {
  const e = effectiveEdgework(bomb.edgework, twist);
  const a: Answers = {};
  if (bomb.wires) a.wires = wiresAnswer(bomb.wires, rules.wires, e, twist);
  if (bomb.keypad) a.keypad = keypadAnswer(bomb.keypad, rules.keypad, e, twist);
  if (bomb.pulse) a.pulse = pulseAnswer(bomb.pulse, rules.pulse, e);
  if (bomb.gyro) a.gyro = gyroAnswer(rules.gyro, e);
  if (bomb.toollock) a.toollock = toolLockAnswer(bomb.toollock, rules.toollock, e);
  return a;
}

/** Everything a round needs, from the four setup choices. */
export function setupRound(code: string, team: Team, round: Round, attempt: number) {
  const rules = generateRules(code);
  const modules = moduleSet(code, round);
  const twist = twistsFor(code)[round];
  const bomb = generateBomb(code, team, round, attempt, rules, modules);
  return { rules, modules, twist, bomb, answers: computeAnswers(bomb, rules, twist) };
}
