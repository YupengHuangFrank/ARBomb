// Chinese manual rule text (src/i18n/rules.ts): complete for every rule variant, and the CLASSIC-00
// sentences match hand-written Chinese.
import { describe, expect, it } from 'vitest';
import { generateRules } from '../../src/game/rules';
import { CLASSIC } from '../../src/game/code';
import { CODE_WORDS } from '../../src/game/words';
import {
  INDICATORS, WIRE_COLORS, type Cond, type GyroBucket, type Twist, type WireAction, type WireCount,
} from '../../src/game/types';
import {
  actionTextL, condTextL, gyroBucketLabelL, keypadRuleTextL, pulseRuleTextL, twistTextL, wireRuleSentencesL,
} from '../../src/i18n/rules';
import { actionText, condText, wireRuleSentences } from '../../src/game/modules/wires';

const ZH = ['zh-Hans', 'zh-Hant'] as const;

/** Chinese text: has CJK, no "undefined"/"NaN", and no lower-case English words left over. */
function expectChinese(s: string) {
  expect(s).toMatch(/[一-鿿]/);
  expect(s).not.toMatch(/undefined|NaN|null/);
  expect(s).not.toMatch(/[a-z]/);
}

const ALL_CONDS: Cond[] = [
  ...WIRE_COLORS.flatMap((c): Cond[] => [
    { t: 'hasColor', c }, { t: 'exactly', c, k: 1 }, { t: 'exactly', c, k: 2 }, { t: 'noColor', c },
    { t: 'firstIs', c }, { t: 'lastIs', c },
    ...WIRE_COLORS.filter((b) => b !== c).map((b): Cond => ({ t: 'moreThan', a: c, b })),
  ]),
  { t: 'firstLastSame' }, { t: 'serialEven' }, { t: 'serialOdd' }, { t: 'serialVowel' }, { t: 'serialNoVowel' },
  { t: 'batteriesAtLeast', k: 1 }, { t: 'batteriesAtLeast', k: 2 }, { t: 'batteriesAtLeast', k: 3 },
  ...INDICATORS.flatMap((L): Cond[] => [{ t: 'lit', L }, { t: 'unlit', L }]),
];

const ALL_ACTIONS: WireAction[] = [
  ...[1, 2, 3, 4, 5].map((k): WireAction => ({ t: 'pos', k })),
  { t: 'last' },
  ...WIRE_COLORS.flatMap((c): WireAction[] => [
    { t: 'firstOf', c }, { t: 'lastOf', c }, { t: 'secondOf', c }, { t: 'lastNot', c },
  ]),
];

describe('Chinese manual rule text', () => {
  it('covers every condition and action variant', () => {
    for (const l of ZH) {
      const seen = new Set<string>();
      for (const c of ALL_CONDS) { const s = condTextL(c, l); expectChinese(s); seen.add(s); }
      expect(seen.size).toBe(ALL_CONDS.length); // every variant reads differently
      for (const n of [3, 4, 5]) for (const a of ALL_ACTIONS) {
        if (a.t === 'pos' && a.k > n) continue;
        expectChinese(actionTextL(a, n, l));
      }
      for (const tw of ['COUNT_FROM_RIGHT', 'SWAP_LIGHTS', 'BATTERY_DRAIN', 'REVERSE_KEYPAD'] as Twist[]) expectChinese(twistTextL(tw, l));
      for (const b of ['low', 'mid', 'high'] as GyroBucket[]) expect(gyroBucketLabelL(b, l)).toMatch(/[一-鿿]/);
    }
  });

  it('keeps every number of the English text', () => {
    const nums = (s: string) => (s.match(/\d+(\.\d+)?/g) ?? []).sort();
    for (const l of ZH) {
      for (const c of ALL_CONDS) expect(nums(condTextL(c, l))).toEqual(nums(condText(c)));
    }
  });

  it('gives three sentences per wire count for CLASSIC-00 and 60 generated codes', () => {
    const codes = [CLASSIC, ...Array.from({ length: 60 }, (_, i) => `${CODE_WORDS[i % CODE_WORDS.length]}-${String((i * 37) % 100).padStart(2, '0')}`)];
    for (const code of codes) {
      const r = generateRules(code);
      for (const l of ZH) {
        for (const n of [3, 4, 5] as WireCount[]) {
          const zh = wireRuleSentencesL(r.wires[n], n, l);
          expect(zh).toHaveLength(3);
          zh.forEach(expectChinese);
          // Same positional ordinals as English ("third wire" -> 第三).
          const en = wireRuleSentences(r.wires[n], n);
          const ords = ['first', 'second', 'third', 'fourth', 'fifth'];
          const zhOrd = ['第一', '第二', '第三', '第四', '第五'];
          en.forEach((s, i) => ords.forEach((o, k) => {
            if (new RegExp(`cut the ${o} wire`).test(s)) expect(zh[i]).toContain(`${zhOrd[k]}${l === 'zh-Hans' ? '根' : '條'}${l === 'zh-Hans' ? '导线' : '導線'}`);
          }));
        }
        expectChinese(keypadRuleTextL(r.keypad, l));
        expectChinese(pulseRuleTextL(r.pulse, l));
        expect(pulseRuleTextL(r.pulse, l)).toContain(`${r.pulse.k} `);
      }
    }
  });

  it('English goes straight through to the game text', () => {
    const r = generateRules(CLASSIC);
    expect(wireRuleSentencesL(r.wires[4], 4, 'en')).toEqual(wireRuleSentences(r.wires[4], 4));
    expect(actionTextL({ t: 'pos', k: 2 }, 3, 'en')).toBe(actionText({ t: 'pos', k: 2 }, 3));
  });

  it('CLASSIC-00 in Simplified Chinese', () => {
    const r = generateRules(CLASSIC);
    expect(wireRuleSentencesL(r.wires[3], 3, 'zh-Hans')).toEqual([
      '如果至少有一根黄色导线，且序列号的最后一位数字是偶数，就剪断第一根黄色导线。',
      '否则，如果第一根和最后一根导线颜色相同，就剪断中间那根导线。',
      '否则，剪断第一根导线。',
    ]);
    expect(wireRuleSentencesL(r.wires[4], 4, 'zh-Hans')).toEqual([
      '如果恰好有两根黑色导线，就剪断第二根黑色导线。',
      '否则，如果炸弹上至少有 2 节电池，且没有白色导线，就剪断第三根导线。',
      '否则，剪断最后一根不是红色的导线。',
    ]);
    expect(wireRuleSentencesL(r.wires[5], 5, 'zh-Hans')).toEqual([
      '如果序列号含有元音字母（A、E 或 U），且最后一根导线是蓝色，就剪断第四根导线。',
      '否则，如果黄色导线比蓝色导线多，就剪断第一根黄色导线。',
      '否则，剪断第二根导线。',
    ]);
    expect(keypadRuleTextL(r.keypad, 'zh-Hans')).toBe('按数字从小到大的顺序按键。如果 VOX 指示灯亮着，就从大到小按。');
    expect(pulseRuleTextL(r.pulse, 'zh-Hans')).toBe('找到这个序列，把频率调到它对应的数值。如果炸弹上至少有 3 节电池，先加上 0.15。然后按发送按钮。');
    expect(twistTextL('COUNT_FROM_RIGHT', 'zh-Hans')).toBe('导线：从右边开始数位置。第一根导线是最右边那根。');
  });

  it('CLASSIC-00 in Traditional Chinese', () => {
    const r = generateRules(CLASSIC);
    expect(wireRuleSentencesL(r.wires[3], 3, 'zh-Hant')).toEqual([
      '如果至少有一條黃色導線，且序列號的最後一位數字是偶數，就剪斷第一條黃色導線。',
      '否則，如果第一條和最後一條導線顏色相同，就剪斷中間那條導線。',
      '否則，剪斷第一條導線。',
    ]);
    expect(wireRuleSentencesL(r.wires[4], 4, 'zh-Hant')).toEqual([
      '如果恰好有兩條黑色導線，就剪斷第二條黑色導線。',
      '否則，如果炸彈上至少有 2 顆電池，且沒有白色導線，就剪斷第三條導線。',
      '否則，剪斷最後一條不是紅色的導線。',
    ]);
    expect(wireRuleSentencesL(r.wires[5], 5, 'zh-Hant')).toEqual([
      '如果序列號含有母音字母（A、E 或 U），且最後一條導線是藍色，就剪斷第四條導線。',
      '否則，如果黃色導線比藍色導線多，就剪斷第一條黃色導線。',
      '否則，剪斷第二條導線。',
    ]);
    expect(keypadRuleTextL(r.keypad, 'zh-Hant')).toBe('按數字從小到大的順序按鍵。如果 VOX 指示燈亮著，就從大到小按。');
    expect(pulseRuleTextL(r.pulse, 'zh-Hant')).toBe('找到這個序列，把頻率調到它對應的數值。如果炸彈上至少有 3 顆電池，先加上 0.15。然後按送出按鈕。');
    expect(twistTextL('SWAP_LIGHTS', 'zh-Hant')).toBe('規則裡提到 ICE 的地方都當作 VOX，提到 VOX 的地方都當作 ICE。');
  });
});
