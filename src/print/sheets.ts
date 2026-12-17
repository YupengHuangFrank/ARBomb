// Plates, tool cards and score sheet (SPEC 25.1): four landscape pages.
import { TOOLS } from '../game/types';
import { esc } from './common';

const img = (name: string, alt: string, cls: string) =>
  `<img class="${cls}" src="./print/${name}.png" alt="${esc(alt)}" decoding="sync">`;

function platePage(team: 'A' | 'B'): string {
  return `<section class="page plate" data-page="plate-${team}">${img(`plate-${team.toLowerCase()}`, `Bomb plate ${team}`, 'plate-img')}</section>`;
}

function cardsPage(): string {
  const cards = TOOLS.map((t) => `<div class="card">${img(`card-${t.toLowerCase()}`, `${t} tool card`, 'card-img')}</div>`).join('');
  return `<section class="page cards" data-page="cards">
  <div class="card-grid">${cards}</div>
  <aside class="card-side">
    <h2>Tool cards</h2>
    <p><b>Print this page twice, one copy per team.</b></p>
    <p>Cut along the dashed lines.</p>
    <p>The Toolkeeper keeps the cards and hands the Defuser the right one for the tool lock.</p>
  </aside>
</section>`;
}

function scorePage(code: string, word: string): string {
  const cols = ['Seconds left', 'Strikes', '+30 first?'];
  const head2 = [...cols, ...cols].map((c) => `<th>${c}</th>`).join('');
  const rows = ['Round 1', 'Round 2', 'Round 3', 'Total'].map((r) =>
    `<tr${r === 'Total' ? ' class="total"' : ''}><th>${r}</th>${'<td></td>'.repeat(6)}</tr>`).join('');
  return `<section class="page score" data-page="score">
  <h1>AR Bomb Defusal · Score sheet</h1>
  <div class="codebox">
    <div><span class="lbl">Game code</span><span class="big">${esc(code)}</span></div>
    <div><span class="lbl">Check word</span><span class="big">${esc(word)}</span></div>
  </div>
  <p class="small">Every phone and every manual page must show this code and check word.</p>
  <table class="stable">
    <thead><tr><th rowspan="2"></th><th colspan="3" class="team">Team A</th><th colspan="3" class="team">Team B</th></tr>
    <tr>${head2}</tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <ul class="scoring">
    <li><b>Defused:</b> score = whole seconds left when the last module was solved.</li>
    <li><b>Exploded</b> (three strikes, time ran out or aborted): score 0.</li>
    <li><b>First team to defuse</b> in a round: +30. The end screen shows the time of the defuse to settle disputes.</li>
    <li><b>Tie after 3 rounds:</b> fewer total strikes wins. Still tied: shared win.</li>
  </ul>
</section>`;
}

export function buildSheets(code: string, word: string): string {
  return [platePage('A'), platePage('B'), cardsPage(), scorePage(code, word)].join('\n');
}
