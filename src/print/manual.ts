// Expert manual (SPEC 25.2): six portrait pages generated from the game code's rule set.
import { GLYPH_PATHS } from '../game/glyphs';
import { GYRO_BUCKET_LABELS, formatFreq, keypadRuleText, pulseRuleText, sortedPulseTable } from '../game/modules/others';
import { wireRuleSentences } from '../game/modules/wires';
import { generateRules } from '../game/rules';
import { TWIST_TEXT, twistsFor } from '../game/twists';
import { GLYPHS, LOCK_ICONS, type GyroBucket, type GyroStep, type LockIcon, type RuleSet, type WireCount } from '../game/types';
import { LOCK_ICON_PATHS } from '../render/icons';
import { esc, swatch } from './common';
import { wiresColumnSvg } from './wiresMap';

const TOTAL = 6;

function page(i: number, role: 'Reader' | 'Toolkeeper', title: string, code: string, word: string, body: string): string {
  return `<section class="page" data-page="${i}">
  <header class="ph"><span class="role">${role} · Page ${i} of ${TOTAL}</span><span class="ptitle">${esc(title)}</span></header>
  <div class="body">${body}</div>
  <footer class="pf">Game code ${esc(code)} · Check word ${esc(word)} · Experts only. Never show this page to the Defuser.</footer>
</section>`;
}

function twistBox(code: string): string {
  const t = twistsFor(code);
  const row = (r: 1 | 2 | 3) => {
    const tw = t[r];
    return `<li><b>Round ${r}:</b> ${tw ? esc(TWIST_TEXT[tw]) : 'no twist.'}</li>`;
  };
  return `<div class="twist"><h3>Twists</h3><ul>${row(1)}${row(2)}${row(3)}</ul>
  <p class="small">A twist changes how you read the rules for that whole round. Check which round you are playing.</p></div>`;
}

const glyphSvg = (d: string, size: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><path d="${d}" fill="none" stroke="#111" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const lockSvg = (icon: LockIcon, size: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><path d="${LOCK_ICON_PATHS[icon].d}" fill="#111" fill-rule="evenodd"/></svg>`;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- Page 1: twists and wires ----------
function pageWires(rules: RuleSet): string {
  const ns: WireCount[] = [3, 4, 5];
  const cols = ns.map((n) => `<div class="wcol">${wiresColumnSvg(n, rules.wires[n])}</div>`).join('');
  const sentences = ns.map((n) => `<div class="wcol"><h4>${n} wires</h4><ol class="rules">${
    wireRuleSentences(rules.wires[n], n).map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>`).join('');
  return `<h2>Wires</h2>
  <p>Count the wires, then use that column. Wires are numbered <b>left to right as seen from the FRONT</b> of the bomb
  (the side with the ICE and VOX lights). Wire colours: ${['red', 'blue', 'yellow', 'white', 'black'].map((c) => swatch(c)).join(' ')}.</p>
  <div class="wgrid">${cols}</div>
  <div class="wgrid sentences">${sentences}</div>
  <p class="small">Cut exactly one wire. A wrong cut is a strike; the wire stays cut and the module stays armed.</p>`;
}

// ---------- Page 2: glyph keypad ----------
function pageKeypad(rules: RuleSet): string {
  const cells = GLYPHS.map((g) => `<div class="gcell">${glyphSvg(GLYPH_PATHS[g], 92)}
    <div class="gname">${g}</div><div class="gnum">${rules.keypad.numbers[g]}</div></div>`).join('');
  return `<h2>Glyph keypad</h2>
  <p>The keypad has four keys, each with one of these twelve glyphs. Find each glyph and note its number.</p>
  <div class="ggrid">${cells}</div>
  <p class="rule">${esc(keypadRuleText(rules.keypad))}</p>
  <p class="small">A correct key lights green and stays down. A wrong key is a strike; the keys already pressed stay pressed.</p>`;
}

// ---------- Page 3: pulse light ----------
function blinkDiagram(): string {
  // 0.6 on, 0.2 off, 0.6 on, 0.2 off, 0.6 on, 1.6 dark (seconds), scaled 120 px per second.
  const segs: [string, number, string][] = [
    ['1st colour', 0.6, '#999'], ['', 0.2, '#fff'], ['2nd colour', 0.6, '#999'], ['', 0.2, '#fff'],
    ['3rd colour', 0.6, '#999'], ['long dark pause', 1.6, '#111'],
  ];
  let x = 4;
  const s = 150;
  const parts = segs.map(([label, d, fill]) => {
    const w = d * s;
    const r = `<rect x="${x}" y="8" width="${w}" height="34" fill="${fill}" stroke="#111" stroke-width="1.2"/>` +
      (label ? `<text x="${x + w / 2}" y="30" text-anchor="middle" font-size="12" font-weight="700" fill="${fill === '#111' ? '#fff' : '#111'}">${label}</text>` : '');
    x += w;
    return r;
  }).join('');
  return `<svg class="blink" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x + 4} 62" width="${x + 4}" height="62" font-family="'Segoe UI', Arial, sans-serif">${parts}
  <text x="4" y="58" font-size="10.5" fill="#333">then it repeats from the 1st colour</text></svg>`;
}

function pagePulse(rules: RuleSet): string {
  const rows = sortedPulseTable(rules.pulse).map((r) =>
    `<tr><td>${r.seq.map((c) => swatch(c)).join('<span class="dash">–</span>')}</td><td class="freq">${formatFreq(r.freq)}</td></tr>`).join('');
  return `<h2>Pulse light</h2>
  <p>A lamp blinks a sequence of <b>three colours</b> (red, blue or white), one after another, then stays dark for a
  <b>long pause</b>. The colour right after the long pause is the first colour.</p>
  ${blinkDiagram()}
  <table class="ptable"><thead><tr><th>Sequence (1st – 2nd – 3rd)</th><th>Frequency</th></tr></thead><tbody>${rows}</tbody></table>
  <p class="rule">${esc(pulseRuleText(rules.pulse))}</p>
  <h3>The dial</h3>
  <ul>
    <li>The display shows the current frequency, like <b>3.40</b>. It starts at 3.00 and goes from 3.00 to 4.60.</li>
    <li>The <b>left arrow</b> lowers it by 0.05, the <b>right arrow</b> raises it by 0.05. Hold an arrow to step quickly.</li>
    <li>Press <b>SEND</b> when the display shows your answer. A wrong value is a strike and the dial keeps its value.
    The right value solves the module and the lamp turns solid green.</li>
  </ul>`;
}

// ---------- Page 4: twists and edgework ----------
function edgeworkDiagram(): string {
  const batt = (x: number, y: number) =>
    `<rect x="${x}" y="${y}" width="34" height="16" rx="3" fill="#fff" stroke="#111" stroke-width="1.5"/><rect x="${x + 34}" y="${y + 5}" width="4" height="6" fill="#111"/>`;
  return `<svg class="edge" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 300" width="520" height="300" font-family="'Segoe UI', Arial, sans-serif">
  <text x="260" y="18" text-anchor="middle" font-size="12" fill="#333">The bomb seen from above</text>
  <rect x="140" y="60" width="240" height="160" rx="10" fill="#eee" stroke="#111" stroke-width="2.5"/>
  <text x="260" y="146" text-anchor="middle" font-size="13" fill="#555">modules on top</text>
  <text x="260" y="44" text-anchor="middle" font-size="13" font-weight="700">BACK: serial number</text>
  <rect x="215" y="62" width="90" height="20" fill="#fff" stroke="#111" stroke-width="1.5"/>
  <text x="260" y="77" text-anchor="middle" font-size="12" font-family="Consolas, monospace" font-weight="700">KA3B97</text>
  <text x="70" y="128" text-anchor="middle" font-size="13" font-weight="700">LEFT</text>
  <text x="70" y="144" text-anchor="middle" font-size="12">batteries</text>
  ${batt(100, 110)}${batt(100, 140)}
  <text x="450" y="128" text-anchor="middle" font-size="13" font-weight="700">RIGHT</text>
  <text x="450" y="144" text-anchor="middle" font-size="12">batteries</text>
  ${batt(382, 125)}
  <circle cx="200" cy="212" r="10" fill="#ffd400" stroke="#111" stroke-width="1.5"/>
  <text x="200" y="244" text-anchor="middle" font-size="12" font-weight="700">ICE (lit)</text>
  <circle cx="320" cy="212" r="10" fill="#555" stroke="#111" stroke-width="1.5"/>
  <text x="320" y="244" text-anchor="middle" font-size="12" font-weight="700">VOX (unlit)</text>
  <rect x="140" y="262" width="240" height="22" fill="#111"/>
  <text x="260" y="278" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">FRONT (black bar on the plate)</text>
  </svg>`;
}

function pageEdgework(code: string): string {
  return `${twistBox(code)}
  <h2>Edgework</h2>
  <p>Many rules depend on details on the sides of the bomb. Ask the Defuser to walk around it and read them out.</p>
  ${edgeworkDiagram()}
  <div class="edgelist">
    <div><h3>Serial number</h3><ul>
      <li>On the <b>back</b> side of the bomb, 6 characters.</li>
      <li>The vowels are <b>A, E and U</b> only.</li>
      <li>The last character is always a digit. That is "the serial number's last digit". <b>0 is even.</b></li></ul></div>
    <div><h3>Batteries</h3><ul>
      <li>On the <b>left and right</b> sides (0 to 4 in total).</li>
      <li>Count <b>both sides</b> and add them up.</li></ul></div>
    <div><h3>Indicator lights</h3><ul>
      <li>On the <b>front</b> side: <b>ICE on the left</b>, <b>VOX on the right</b>. Both are always there.</li>
      <li><b>Lit</b> = glowing ${swatch('yellow')}. Unlit = dark.</li></ul></div>
  </div>`;
}

// ---------- Page 5: gyro level ----------
function gyroDiagram(): string {
  const ring = (a: number, c: string) => {
    const r = (a * Math.PI) / 180;
    const x = 110 + 52 * Math.cos(r), y = 110 - 52 * Math.sin(r);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="19" fill="none" stroke="${c}" stroke-width="5"/>`;
  };
  return `<svg class="dish" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 230" width="220" height="230" font-family="'Segoe UI', Arial, sans-serif">
  <circle cx="110" cy="110" r="95" fill="#f2f2f2" stroke="#111" stroke-width="2.5"/>
  ${ring(90, '#1e63d6')}${ring(210, '#ffd400')}${ring(330, '#e53935')}
  <circle cx="110" cy="58" r="6" fill="#fff" stroke="#111" stroke-width="1.5"/>
  <text x="110" y="224" text-anchor="middle" font-size="11" fill="#333">Example: bubble in the blue ring</text>
  </svg>`;
}

function stepsHtml(steps: readonly GyroStep[]): string {
  return steps.map((s) => `${swatch(s.ring)} ring for <b>${s.holdSec} seconds</b>`).join(', <b>then</b> ');
}

function pageGyro(rules: RuleSet): string {
  const buckets: GyroBucket[] = ['low', 'mid', 'high'];
  const rows = buckets.map((b) => `<tr><td>${cap(GYRO_BUCKET_LABELS[b])}</td><td>${stepsHtml(rules.gyro[b])}</td></tr>`).join('');
  return `<h2>Gyro level</h2>
  <div class="gyro-top">${gyroDiagram()}<div>
  <h3>START</h3>
  <p>The bubble is locked in the centre until the Defuser taps the module's <b>START</b> button (front-left corner).
  Read this page first; nothing can go wrong before START.</p>
  <h3>Moving the bubble</h3>
  <p>After START, tilt the paper. The bubble rises toward the <b>high side</b>, like a real spirit level.</p>
  </div></div>
  <h3>In the ring</h3>
  <p>The bubble is <b>in the ring</b> when it sits fully inside the coloured circle. Hold it there for the time in the table.
  Leaving the ring resets that ring's time to 0. An arc around the ring shows the progress. When a step is done, the
  module's light blinks once: go on to the next step.</p>
  <table class="gtable"><thead><tr><th>Batteries</th><th>Hold the bubble in the</th></tr></thead><tbody>${rows}</tbody></table>
  <p class="rule">Rolling off the dish is a strike.</p>
  <p class="small">After a roll-off the bubble goes back to the centre and the current ring's time restarts.</p>`;
}

// ---------- Page 6: tool lock ----------
function pageToolLock(rules: RuleSet): string {
  const L = rules.toollock.column;
  const icons = LOCK_ICONS.map((i) => `<div class="licon">${lockSvg(i, 120)}<div class="lname">${cap(i)}</div></div>`).join('');
  const rows = LOCK_ICONS.map((i) => `<tr><th>${lockSvg(i, 40)}<span>${cap(i)}</span></th>
    <td>${rules.toollock.grid[i].lit}</td><td>${rules.toollock.grid[i].unlit}</td></tr>`).join('');
  return `<h2>Tool lock</h2>
  <p>A padlock on the bomb shows one of these three icons. Ask the Defuser which one.</p>
  <div class="licons">${icons}</div>
  <p>Then check whether the <b>${L}</b> light is lit, and find the tool:</p>
  <table class="ltable"><thead><tr><th>Icon</th><th>${L} lit</th><th>${L} unlit</th></tr></thead><tbody>${rows}</tbody></table>
  <h3>Using the tool</h3>
  <ul>
    <li>Hand the Defuser that <b>tool card</b>. They hold it in front of the camera for about one second.</li>
    <li>The right tool opens the padlock and solves the module. A wrong tool is a strike.</li>
    <li>The bomb plate does not need to be in view while the card is shown.</li>
  </ul>`;
}

export function buildManual(code: string, word: string): string {
  const rules = generateRules(code);
  return [
    page(1, 'Reader', 'Twists and Wires', code, word, twistBox(code) + pageWires(rules)),
    page(2, 'Reader', 'Glyph keypad', code, word, pageKeypad(rules)),
    page(3, 'Reader', 'Pulse light', code, word, pagePulse(rules)),
    page(4, 'Toolkeeper', 'Twists and Edgework', code, word, pageEdgework(code)),
    page(5, 'Toolkeeper', 'Gyro level', code, word, pageGyro(rules)),
    page(6, 'Toolkeeper', 'Tool lock', code, word, pageToolLock(rules)),
  ].join('\n');
}
