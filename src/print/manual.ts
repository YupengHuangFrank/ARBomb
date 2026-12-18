// Expert manual (SPEC 25.2): portrait pages generated from the game code's rule set, in English,
// Simplified or Traditional Chinese. On a phone-sized screen the same HTML is laid out as one long,
// large-type column with a sticky contents bar (manual.css); print output is unaffected.
import { GLYPH_PATHS } from '../game/glyphs';
import { formatFreq, sortedPulseTable } from '../game/modules/others';
import { generateRules } from '../game/rules';
import { twistsFor } from '../game/twists';
import {
  GLYPHS, LOCK_ICONS, type GyroBucket, type GyroStep, type LockIcon, type Round, type RuleSet, type Twist, type WireCount,
} from '../game/types';
import { COLOR, GLYPH, LOCK_ICON, MODULE, ROLE, TERM, toolLabel } from '../i18n/glossary';
import type { Lang } from '../i18n/lang';
import {
  colorWord, gyroBucketLabelL, keypadRuleTextL, pulseRuleTextL, roundLabel, twistTextL, wireRuleSentencesL,
} from '../i18n/rules';
import { LOCK_ICON_PATHS } from '../render/icons';
import { esc, swatch } from './common';
import { S } from './strings';
import { wiresColumnSvg } from './wiresMap';

type Role = 'reader' | 'toolkeeper';
interface PageDef { role: Role; title: string; body: string }
type Twists = Record<Round, Twist | null>;
/** Test hook: render given rules/twists instead of the code's (used to check worst-case text fits). */
export interface ManualOverride { rules?: RuleSet; twists?: Twists }

const colon = (l: Lang) => (l === 'en' ? ':' : '：');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Colour name for a swatch label: "red" / "红". */
const cName = (c: keyof typeof COLOR, l: Lang) => COLOR[c][l];

function page(i: number, total: number, p: PageDef, code: string, word: string, lang: Lang): string {
  const role = ROLE[p.role][lang];
  return `<section class="page" data-page="${i}">
  <header class="ph"><span class="role">${esc(role)} · ${esc(S.pageOf(i, total, lang))}</span><span class="ptitle">${esc(p.title)}</span></header>
  <div class="body">${p.body}</div>
  <footer class="pf">${esc(TERM.gameCode[lang])} ${esc(code)} · ${esc(TERM.checkWord[lang])} ${esc(word)} · ${esc(S.expertsOnly[lang])}</footer>
</section>`;
}

function twistBox(t: Twists, lang: Lang, id: string | null): string {
  const row = (r: 1 | 2 | 3) => {
    const tw = t[r];
    return `<li><b>${esc(roundLabel(r, lang))}${colon(lang)}</b>${lang === 'en' ? ' ' : ''}${tw ? esc(twistTextL(tw, lang)) : esc(S.noTwist[lang])}</li>`;
  };
  return `<div class="twist"${id ? ` id="${id}"` : ''}><h3>${esc(S.twistHead[lang])} <span class="small">${esc(S.twistNote[lang])}</span></h3>
  <ul>${row(1)}${row(2)}${row(3)}</ul></div>`;
}

const glyphSvg = (d: string, size: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><path d="${d}" fill="none" stroke="#111" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const lockSvg = (icon: LockIcon, size: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><path d="${LOCK_ICON_PATHS[icon].d}" fill="#111" fill-rule="evenodd"/></svg>`;

// ---------- Wires ----------
function pageWires(rules: RuleSet, lang: Lang): string {
  const ns: WireCount[] = [3, 4, 5];
  // Grid order: the three maps, then the three sentence lists (print). On a phone each map is followed
  // by its own sentences (CSS `order: var(--o)`).
  const maps = ns.map((n, i) => `<div class="wcol wmap" style="--o:${2 * i}">${wiresColumnSvg(n, rules.wires[n], lang)}</div>`).join('');
  const texts = ns.map((n, i) => `<div class="wcol wtext" style="--o:${2 * i + 1}"><h4>${esc(S.nWires(n, lang))}</h4><ol class="rules">${
    wireRuleSentencesL(rules.wires[n], n, lang).map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>`).join('');
  const sw = (['red', 'blue', 'yellow', 'white', 'black'] as const).map((c) => swatch(c, cName(c, lang))).join(lang === 'en' ? ' ' : '');
  return `<h2 id="sec-wires">${esc(MODULE.wires[lang])}</h2>
  <p>${S.wiresIntro(sw, lang)} <b>${esc(S.wiresCutOne[lang])}</b></p>
  <div class="wgrid">${maps}${texts}</div>`;
}

// ---------- Glyph keypad ----------
function pageKeypad(rules: RuleSet, lang: Lang): string {
  const cells = GLYPHS.map((g) => `<div class="gcell">${glyphSvg(GLYPH_PATHS[g], 92)}
    <div class="gname">${esc(GLYPH[g][lang])}</div><div class="gnum">${rules.keypad.numbers[g]}</div></div>`).join('');
  return `<h2 id="sec-keypad">${esc(MODULE.keypad[lang])}</h2>
  <p>${esc(S.keypadIntro[lang])}</p>
  <div class="ggrid">${cells}</div>
  <p class="rule">${esc(keypadRuleTextL(rules.keypad, lang))}</p>
  <p class="small">${esc(S.keypadNote[lang])}</p>`;
}

// ---------- Pulse light ----------
function blinkDiagram(lang: Lang): string {
  // 0.6 on, 0.2 off, 0.6 on, 0.2 off, 0.6 on, 1.6 dark (seconds); widths proportional to time.
  const segs: [string, number, string][] = [
    [S.blink1[lang], 0.6, 'on'], ['', 0.2, 'off'], [S.blink2[lang], 0.6, 'on'], ['', 0.2, 'off'],
    [S.blink3[lang], 0.6, 'on'], [S.blinkPause[lang], 1.6, 'dark'],
  ];
  const boxes = segs.map(([label, d, kind]) => `<span class="seg ${kind}" style="flex-grow:${d * 10}">${esc(label)}</span>`).join('');
  return `<figure class="blink"><div class="segs">${boxes}</div><figcaption>${esc(S.blinkRepeat[lang])}</figcaption></figure>`;
}

function pagePulse(rules: RuleSet, lang: Lang): string {
  const rows = sortedPulseTable(rules.pulse).map((r) =>
    `<tr><td class="seq">${r.seq.map((c) => swatch(c, cName(c, lang))).join('<span class="dash">–</span>')}</td><td class="freq">${formatFreq(r.freq)}</td></tr>`).join('');
  return `<h2 id="sec-pulse">${esc(MODULE.pulse[lang])}</h2>
  <p>${S.pulseIntro[lang]}</p>
  ${blinkDiagram(lang)}
  <table class="ptable"><thead><tr><th>${esc(S.pulseSeqHead[lang])}</th><th>${esc(S.pulseFreqHead[lang])}</th></tr></thead><tbody>${rows}</tbody></table>
  <p class="rule">${esc(pulseRuleTextL(rules.pulse, lang))}</p>
  <h3>${esc(S.dialHead[lang])}</h3>
  <ul>
    <li>${S.dial1[lang]}</li>
    <li>${S.dial2[lang]}</li>
    <li>${S.dial3[lang]}</li>
  </ul>`;
}

// ---------- Edgework ----------
function edgeworkDiagram(lang: Lang): string {
  const T = (s: { en: string; 'zh-Hans': string; 'zh-Hant': string }) => esc(s[lang]);
  const batt = (x: number, y: number) =>
    `<rect x="${x}" y="${y}" width="34" height="16" rx="3" fill="#fff" stroke="#111" stroke-width="1.5"/><rect x="${x + 34}" y="${y + 5}" width="4" height="6" fill="#111"/>`;
  return `<svg class="edge" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 318" width="520" height="318">
  <text x="260" y="18" text-anchor="middle" font-size="15" fill="#333">${T(S.dTop)}</text>
  <rect x="140" y="64" width="240" height="160" rx="10" fill="#eee" stroke="#111" stroke-width="2.5"/>
  <text x="260" y="150" text-anchor="middle" font-size="15" fill="#555">${T(S.dModules)}</text>
  <text x="260" y="50" text-anchor="middle" font-size="16" font-weight="700">${T(S.dBack)}</text>
  <rect x="210" y="66" width="100" height="22" fill="#fff" stroke="#111" stroke-width="1.5"/>
  <text x="260" y="83" text-anchor="middle" font-size="14" font-family="Consolas, monospace" font-weight="700">KA3B97</text>
  <text x="54" y="126" text-anchor="middle" font-size="16" font-weight="700">${T(S.dLeft)}</text>
  <text x="54" y="146" text-anchor="middle" font-size="15">${T(S.dBatteries)}</text>
  ${batt(98, 112)}${batt(98, 142)}
  <text x="470" y="126" text-anchor="middle" font-size="16" font-weight="700">${T(S.dRight)}</text>
  <text x="470" y="146" text-anchor="middle" font-size="15">${T(S.dBatteries)}</text>
  ${batt(384, 127)}
  <circle cx="200" cy="208" r="10" fill="#ffd400" stroke="#111" stroke-width="1.5"/>
  <text x="200" y="252" text-anchor="middle" font-size="15" font-weight="700">${T(S.dIce)}</text>
  <circle cx="320" cy="208" r="10" fill="#555" stroke="#111" stroke-width="1.5"/>
  <text x="320" y="252" text-anchor="middle" font-size="15" font-weight="700">${T(S.dVox)}</text>
  <rect x="110" y="270" width="300" height="28" fill="#111"/>
  <text x="260" y="290" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">${T(S.dFront)}</text>
  </svg>`;
}

function pageEdgework(tw: Twists, lang: Lang): string {
  const li = (xs: string[]) => xs.map((x) => `<li>${x}</li>`).join('');
  return `${twistBox(tw, lang, null)}
  <h2 id="sec-edgework">${esc(S.edgeHead[lang])}</h2>
  <p>${esc(S.edgeIntro[lang])}</p>
  ${edgeworkDiagram(lang)}
  <div class="edgelist">
    <div><h3>${esc(S.edgeSerialHead[lang])}</h3><ul>${li(S.edgeSerial.map((s) => s[lang]))}</ul></div>
    <div><h3>${esc(S.edgeBattHead[lang])}</h3><ul>${li(S.edgeBatt.map((s) => s[lang]))}</ul></div>
    <div><h3>${esc(S.edgeLightsHead[lang])}</h3><ul>${li(S.edgeLights(swatch('yellow', cName('yellow', lang)), lang))}</ul></div>
  </div>`;
}

// ---------- Gyro level ----------
function gyroDiagram(): string {
  const ring = (a: number, c: string) => {
    const r = (a * Math.PI) / 180;
    const x = 110 + 52 * Math.cos(r), y = 110 - 52 * Math.sin(r);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="19" fill="none" stroke="${c}" stroke-width="5"/>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="220" height="220">
  <circle cx="110" cy="110" r="95" fill="#f2f2f2" stroke="#111" stroke-width="2.5"/>
  ${ring(90, '#1e63d6')}${ring(210, '#ffd400')}${ring(330, '#e53935')}
  <circle cx="110" cy="58" r="6" fill="#fff" stroke="#111" stroke-width="1.5"/>
  </svg>`;
}

function stepsHtml(steps: readonly GyroStep[], lang: Lang): string {
  return steps.map((s) => S.gyroStep(swatch(s.ring, lang === 'en' ? s.ring : colorWord(s.ring, lang)), s.holdSec, lang))
    .join(S.gyroThen[lang]);
}

function pageGyro(rules: RuleSet, lang: Lang): string {
  const buckets: GyroBucket[] = ['low', 'mid', 'high'];
  const rows = buckets.map((b) => `<tr><td>${esc(gyroBucketLabelL(b, lang))}</td><td>${stepsHtml(rules.gyro[b], lang)}</td></tr>`).join('');
  return `<h2 id="sec-gyro">${esc(MODULE.gyro[lang])}</h2>
  <div class="gyro-top"><figure class="dish">${gyroDiagram()}<figcaption>${esc(S.gyroExample[lang])}</figcaption></figure><div>
  <h3>${esc(S.gyroStartHead[lang])}</h3>
  <p>${S.gyroStart[lang]}</p>
  <h3>${esc(S.gyroMoveHead[lang])}</h3>
  <p>${S.gyroMove[lang]}</p>
  </div></div>
  <h3>${esc(S.gyroRingHead[lang])}</h3>
  <p>${S.gyroRing[lang]}</p>
  <table class="gtable"><thead><tr><th>${esc(S.gyroBattHead[lang])}</th><th>${esc(S.gyroHoldHead[lang])}</th></tr></thead><tbody>${rows}</tbody></table>
  <p class="rule">${esc(S.gyroRoll[lang])}</p>
  <p class="small">${esc(S.gyroRollNote[lang])}</p>`;
}

// ---------- Tool lock ----------
function pageToolLock(rules: RuleSet, lang: Lang): string {
  const L = rules.toollock.column;
  const icons = LOCK_ICONS.map((i) => `<div class="licon">${lockSvg(i, 120)}<div class="lname">${esc(cap(LOCK_ICON[i][lang]))}</div></div>`).join('');
  const tool = (t: Parameters<typeof toolLabel>[0]) => esc(toolLabel(t, lang)).replace('（', '<wbr>（');
  const rows = LOCK_ICONS.map((i) => `<tr><th>${lockSvg(i, 40)}<span>${esc(cap(LOCK_ICON[i][lang]))}</span></th>
    <td>${tool(rules.toollock.grid[i].lit)}</td><td>${tool(rules.toollock.grid[i].unlit)}</td></tr>`).join('');
  const names = lang === 'en' ? '' : `<p class="small">${esc(S.lockCardNames[lang])}</p>`;
  return `<h2 id="sec-toollock">${esc(MODULE.toollock[lang])}</h2>
  <p>${esc(S.lockIntro[lang])}</p>
  <div class="licons">${icons}</div>
  <p>${S.lockCheck(L, lang)}</p>
  <table class="ltable"><thead><tr><th>${esc(S.lockIcon[lang])}</th><th>${esc(S.lockLit(L, lang))}</th><th>${esc(S.lockUnlit(L, lang))}</th></tr></thead><tbody>${rows}</tbody></table>
  ${names}
  <h3>${esc(S.lockUseHead[lang])}</h3>
  <ul>${S.lockUse.map((s) => `<li>${s[lang]}</li>`).join('')}</ul>`;
}

/** The manual's pages in order: Reader pages first, then Toolkeeper pages. */
export function manualPages(code: string, lang: Lang, o: ManualOverride = {}): PageDef[] {
  const rules = o.rules ?? generateRules(code);
  const tw = o.twists ?? twistsFor(code);
  return [
    { role: 'reader', title: S.titleTwistsWires[lang], body: twistBox(tw, lang, 'sec-twists') + pageWires(rules, lang) },
    { role: 'reader', title: MODULE.keypad[lang], body: pageKeypad(rules, lang) },
    { role: 'reader', title: MODULE.pulse[lang], body: pagePulse(rules, lang) },
    { role: 'toolkeeper', title: S.titleTwistsEdge[lang], body: pageEdgework(tw, lang) },
    { role: 'toolkeeper', title: MODULE.gyro[lang], body: pageGyro(rules, lang) },
    { role: 'toolkeeper', title: MODULE.toollock[lang], body: pageToolLock(rules, lang) },
  ];
}

/** "1–3" / "4–6": the page ranges of each role, for the screen note. */
export function roleRanges(pages: readonly PageDef[]): Record<Role, string> {
  const range = (r: Role) => {
    const idx = pages.map((p, i) => (p.role === r ? i + 1 : 0)).filter(Boolean);
    return idx.length > 1 ? `${idx[0]}–${idx[idx.length - 1]}` : String(idx[0]);
  };
  return { reader: range('reader'), toolkeeper: range('toolkeeper') };
}

/** Screen-only sticky contents bar (jump links between the module sections). */
export function manualToc(lang: Lang): string {
  const links: [string, string][] = [
    ['sec-twists', S.tocTwists[lang]], ['sec-wires', MODULE.wires[lang]], ['sec-keypad', MODULE.keypad[lang]],
    ['sec-pulse', MODULE.pulse[lang]], ['sec-edgework', S.tocEdge[lang]], ['sec-gyro', MODULE.gyro[lang]],
    ['sec-toollock', MODULE.toollock[lang]],
  ];
  return `<nav class="screen-only toc" aria-label="${esc(S.docManual[lang])}">${links.map(([id, label]) => `<a href="#${id}">${esc(label)}</a>`).join('')}</nav>`;
}

export function buildManual(code: string, word: string, lang: Lang = 'en', o: ManualOverride = {}): string {
  const pages = manualPages(code, lang, o);
  return pages.map((p, i) => page(i + 1, pages.length, p, code, word, lang)).join('\n');
}
