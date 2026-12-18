// Rule text for the Expert manual in every language. English comes straight from src/game/ (tested
// there); Simplified and Traditional Chinese are written here from the same rule data and must mean
// exactly the same: same conditions, same counting direction, same positions, same numbers.
// Pure: no DOM.
import {
  GYRO_BUCKET_LABELS, formatFreq, keypadRuleText, pulseRuleText,
} from '../game/modules/others';
import { actionText, condText, wireRuleSentences } from '../game/modules/wires';
import { TWIST_TEXT } from '../game/twists';
import type {
  Cond, GyroBucket, Indicator, KeypadRules, PulseRules, Twist, WireAction, WireColor, WireRule,
} from '../game/types';
import { COLOR, MODULE, TERM } from './glossary';
import type { Lang } from './lang';

type Zh = Exclude<Lang, 'en'>;

/** Button words exactly as the 3D bomb draws them in Chinese (W1's BOMB_LABEL; the lead switches this
 *  to the glossary at merge). */
export const BTN = {
  send: { en: 'SEND', 'zh-Hans': '发送', 'zh-Hant': '送出' },
  start: { en: 'START', 'zh-Hans': '开始', 'zh-Hant': '開始' },
} as const;

/** Per-script words that differ between Simplified (mainland) and Traditional (Taiwan) usage. */
const W = {
  'zh-Hans': {
    wire: '导线', mw: '根', middle: '中间那根', cut: '剪断', light: '指示灯', litState: '亮着',
    unlitState: '不亮', bomb: '炸弹', batt: '电池', battMw: '节', serial: '序列号', vowel: '元音字母',
    even: '偶数', odd: '奇数', lastDigit: '最后一位数字', ifW: '如果', and: '且', then: '就', otherwise: '否则',
    same: '颜色相同', notC: '不是', more: '多', at: '至少有', none: '没有',
  },
  'zh-Hant': {
    wire: '導線', mw: '條', middle: '中間那條', cut: '剪斷', light: '指示燈', litState: '亮著',
    unlitState: '不亮', bomb: '炸彈', batt: '電池', battMw: '顆', serial: '序列號', vowel: '母音字母',
    even: '偶數', odd: '奇數', lastDigit: '最後一位數字', ifW: '如果', and: '且', then: '就', otherwise: '否則',
    same: '顏色相同', notC: '不是', more: '多', at: '至少有', none: '沒有',
  },
} as const;

const ORD_ZH = ['一', '二', '三', '四', '五'];
const NUM_ZH: Record<number, string> = { 1: '一', 2: '两', 3: '三' };
const NUM_ZH_HANT: Record<number, string> = { 1: '一', 2: '兩', 3: '三' };
const numZh = (k: number, l: Zh) => (l === 'zh-Hans' ? NUM_ZH : NUM_ZH_HANT)[k] ?? String(k);

/** "红色" / "紅色": the glossary colour plus 色, as used before a noun. */
export const colorWord = (c: WireColor, lang: Lang) => (lang === 'en' ? c : `${COLOR[c][lang]}色`);

const lightName = (L: Indicator, l: Zh) => `${L} ${W[l].light}`;

function condZh(c: Cond, l: Zh): string {
  const w = W[l];
  const wire = (col: WireColor) => `${colorWord(col, l)}${w.wire}`;
  switch (c.t) {
    case 'hasColor': return `${w.at}一${w.mw}${wire(c.c)}`;
    case 'exactly': return `恰好有${numZh(c.k, l)}${w.mw}${wire(c.c)}`;
    case 'noColor': return `${w.none}${wire(c.c)}`;
    case 'firstIs': return `第一${w.mw}${w.wire}是${colorWord(c.c, l)}`;
    case 'lastIs': return `${l === 'zh-Hans' ? '最后' : '最後'}一${w.mw}${w.wire}是${colorWord(c.c, l)}`;
    case 'firstLastSame': return `第一${w.mw}和${l === 'zh-Hans' ? '最后' : '最後'}一${w.mw}${w.wire}${w.same}`;
    case 'moreThan': return `${wire(c.a)}比${wire(c.b)}${w.more}`;
    case 'serialEven': return `${w.serial}的${w.lastDigit}是${w.even}`;
    case 'serialOdd': return `${w.serial}的${w.lastDigit}是${w.odd}`;
    case 'serialVowel': return `${w.serial}含有${w.vowel}（A、E 或 U）`;
    case 'serialNoVowel': return `${w.serial}不含${w.vowel}（A、E 或 U）`;
    case 'batteriesAtLeast': return `${w.bomb}上${w.at} ${c.k} ${w.battMw}${w.batt}`;
    case 'lit': return `${lightName(c.L, l)}${w.litState}`;
    case 'unlit': return `${lightName(c.L, l)}${w.unlitState}`;
    default: return assertNever(c);
  }
}

function actionZh(a: WireAction, n: number, l: Zh): string {
  const w = W[l];
  const last = l === 'zh-Hans' ? '最后' : '最後';
  switch (a.t) {
    case 'pos': return n === 3 && a.k === 2 ? `${w.cut}${w.middle}${w.wire}` : `${w.cut}第${ORD_ZH[a.k - 1]}${w.mw}${w.wire}`;
    case 'last': return `${w.cut}${last}一${w.mw}${w.wire}`;
    case 'firstOf': return `${w.cut}第一${w.mw}${colorWord(a.c, l)}${w.wire}`;
    case 'lastOf': return `${w.cut}${last}一${w.mw}${colorWord(a.c, l)}${w.wire}`;
    case 'secondOf': return `${w.cut}第二${w.mw}${colorWord(a.c, l)}${w.wire}`;
    case 'lastNot': return `${w.cut}${last}一${w.mw}${w.notC}${colorWord(a.c, l)}的${w.wire}`;
    default: return assertNever(a);
  }
}

function assertNever(x: never): never {
  throw new Error(`No manual text for ${JSON.stringify(x)}`);
}

/** One condition, as printed in a wires-map box. English is lower-case (the map capitalises it). */
export const condTextL = (c: Cond, lang: Lang) => (lang === 'en' ? condText(c) : condZh(c, lang));
/** One action, as printed in a wires-map box. */
export const actionTextL = (a: WireAction, n: number, lang: Lang) => (lang === 'en' ? actionText(a, n) : actionZh(a, n, lang));
/** Word joining the 2nd condition of a check in the map ("and …" / "且…"). */
export const condJoinL = (lang: Lang) => (lang === 'en' ? 'and ' : W[lang].and);

/** Full manual sentences for one wire count (SPEC 11.1 "If …, … Otherwise, if …, … Otherwise, …"). */
export function wireRuleSentencesL(rule: WireRule, n: number, lang: Lang): string[] {
  if (lang === 'en') return wireRuleSentences(rule, n);
  const w = W[lang];
  const conds = (cs: readonly Cond[]) => cs.map((c) => condZh(c, lang)).join(`，${w.and}`);
  const [c1, c2] = rule.checks;
  return [
    `${w.ifW}${conds(c1.conds)}，${w.then}${actionZh(c1.action, n, lang)}。`,
    `${w.otherwise}，${w.ifW}${conds(c2.conds)}，${w.then}${actionZh(c2.action, n, lang)}。`,
    `${w.otherwise}，${actionZh(rule.otherwise, n, lang)}。`,
  ];
}

export function keypadRuleTextL(rules: KeypadRules, lang: Lang): string {
  if (lang === 'en') return keypadRuleText(rules);
  const L = lightName(rules.reverseIf, lang);
  return lang === 'zh-Hans'
    ? `按数字从小到大的顺序按键。如果 ${L}亮着，就从大到小按。`
    : `按數字從小到大的順序按鍵。如果 ${L}亮著，就從大到小按。`;
}

export function pulseRuleTextL(rules: PulseRules, lang: Lang): string {
  if (lang === 'en') return pulseRuleText(rules);
  const add = formatFreq(rules.add);
  return lang === 'zh-Hans'
    ? `找到这个序列，把频率调到它对应的数值。如果炸弹上至少有 ${rules.k} 节电池，先加上 ${add}。然后按${BTN.send['zh-Hans']}按钮。`
    : `找到這個序列，把頻率調到它對應的數值。如果炸彈上至少有 ${rules.k} 顆電池，先加上 ${add}。然後按${BTN.send['zh-Hant']}按鈕。`;
}

export function gyroBucketLabelL(b: GyroBucket, lang: Lang): string {
  if (lang === 'en') return GYRO_BUCKET_LABELS[b].charAt(0).toUpperCase() + GYRO_BUCKET_LABELS[b].slice(1);
  const mw = W[lang].battMw, batt = W[lang].batt;
  switch (b) {
    case 'low': return `0 或 1 ${mw}${batt}`;
    case 'mid': return `2 或 3 ${mw}${batt}`;
    case 'high': return `4 ${mw}${batt}`;
    default: return assertNever(b);
  }
}

const TWIST_ZH: Record<Twist, Record<Zh, string>> = {
  COUNT_FROM_RIGHT: {
    'zh-Hans': '导线：从右边开始数位置。第一根导线是最右边那根。',
    'zh-Hant': '導線：從右邊開始數位置。第一條導線是最右邊那條。',
  },
  SWAP_LIGHTS: {
    'zh-Hans': '规则里提到 ICE 的地方都当作 VOX，提到 VOX 的地方都当作 ICE。',
    'zh-Hant': '規則裡提到 ICE 的地方都當作 VOX，提到 VOX 的地方都當作 ICE。',
  },
  BATTERY_DRAIN: {
    'zh-Hans': '电池数按看到的少算一节（最少算 0 节）。',
    'zh-Hant': '電池數比看到的少算一顆（最少算 0 顆）。',
  },
  REVERSE_KEYPAD: {
    'zh-Hans': `${MODULE.keypad['zh-Hans']}：按规则所说的相反顺序按键。`,
    'zh-Hant': `${MODULE.keypad['zh-Hant']}：按規則所說的相反順序按鍵。`,
  },
};

export const twistTextL = (t: Twist, lang: Lang) => (lang === 'en' ? TWIST_TEXT[t] : TWIST_ZH[t][lang]);

/** "Round 2" / "第 2 回合". */
export const roundLabel = (r: number, lang: Lang) => (lang === 'en' ? `Round ${r}` : `第 ${r} ${TERM.round[lang]}`);
