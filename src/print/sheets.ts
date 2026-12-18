// Plates, tool cards and score sheet (SPEC 25.1): four landscape pages.
// Plates and cards are camera-target images with English text baked in; only the text around them
// is translated (Chinese names the cards as 保险丝（FUSE） so players can match the printed card).
import { TOOLS } from '../game/types';
import { TERM, toolLabel } from '../i18n/glossary';
import type { Lang } from '../i18n/lang';
import { roundLabel } from '../i18n/rules';
import { esc } from './common';
import { S } from './strings';

const img = (name: string, alt: string, cls: string) =>
  `<img class="${cls}" src="./print/${name}.png" alt="${esc(alt)}" decoding="sync">`;

function platePage(team: 'A' | 'B', lang: Lang): string {
  return `<section class="page plate" data-page="plate-${team}">${img(`plate-${team.toLowerCase()}`, S.plateAlt(team, lang), 'plate-img')}</section>`;
}

function cardsPage(lang: Lang): string {
  const cards = TOOLS.map((t) => `<div class="card">${img(`card-${t.toLowerCase()}`, S.cardAlt(toolLabel(t, lang), lang), 'card-img')}</div>`).join('');
  const names = lang === 'en' ? ''
    : `<p>${esc(S.cardsNames[lang])}</p><ul class="cardnames">${TOOLS.map((t) => `<li>${esc(toolLabel(t, lang))}</li>`).join('')}</ul>`;
  return `<section class="page cards" data-page="cards">
  <div class="card-grid">${cards}</div>
  <aside class="card-side">
    <h2>${esc(S.cardsHead[lang])}</h2>
    <p>${S.cardsTwice[lang]}</p>
    <p>${esc(S.cardsCut[lang])}</p>
    <p>${esc(S.cardsKeeper[lang])}</p>
    ${names}
  </aside>
</section>`;
}

function scorePage(code: string, word: string, lang: Lang): string {
  const cols = [S.secondsLeft[lang], cap(TERM.strikes[lang]), S.firstBonus[lang]];
  const head2 = [...cols, ...cols].map((c) => `<th>${esc(c)}</th>`).join('');
  const rows = [1, 2, 3, 0].map((r) =>
    `<tr${r === 0 ? ' class="total"' : ''}><th>${esc(r === 0 ? S.total[lang] : roundLabel(r, lang))}</th>${'<td></td>'.repeat(6)}</tr>`).join('');
  const team = (t: string) => (lang === 'en' ? `${TERM.team.en} ${t}` : `${TERM.team[lang]} ${t}`);
  return `<section class="page score" data-page="score">
  <h1>${esc(S.scoreTitle[lang])}</h1>
  <div class="codebox">
    <div><span class="lbl">${esc(TERM.gameCode[lang])}</span><span class="big">${esc(code)}</span></div>
    <div><span class="lbl">${esc(TERM.checkWord[lang])}</span><span class="big">${esc(word)}</span></div>
  </div>
  <p class="small">${esc(S.scoreNote[lang])}</p>
  <table class="stable">
    <thead><tr><th rowspan="2"></th><th colspan="3" class="team">${esc(team('A'))}</th><th colspan="3" class="team">${esc(team('B'))}</th></tr>
    <tr>${head2}</tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <ul class="scoring">${S.scoring.map((s) => `<li>${s[lang]}</li>`).join('')}</ul>
</section>`;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function buildSheets(code: string, word: string, lang: Lang = 'en'): string {
  return [platePage('A', lang), platePage('B', lang), cardsPage(lang), scorePage(code, word, lang)].join('\n');
}
