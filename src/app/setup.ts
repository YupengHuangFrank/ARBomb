// SPEC 14.1: setup screen.
import { checkWord, CODE_HINT, newGameCode, normaliseCode } from '../game/code';
import type { Round, Team } from '../game/types';
import type { Settings } from './settings';

export function renderSetup(root: HTMLElement, s: Settings, onArm: (s: Settings) => void) {
  const el = document.createElement('div');
  el.className = 'setup';
  el.innerHTML = `
    <header><h1>AR Bomb Defusal</h1><p>Two teams of three. One Defuser with the phone, two Experts with the manual.</p></header>
    <label class="field"><span>Game code</span>
      <div class="code-row">
        <input id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" />
        <div class="check"><small>Check word</small><b id="check"></b></div>
      </div>
      <small id="code-err" class="err"></small>
    </label>
    <div class="field"><span>Team</span><div class="seg" id="team">
      <button data-v="A">Team A</button><button data-v="B">Team B</button></div></div>
    <div class="field"><span>Round</span><div class="seg" id="round">
      <button data-v="1">1</button><button data-v="2">2</button><button data-v="3">3</button></div></div>
    <label class="toggle"><input type="checkbox" id="tags" /><span>Colour tags (colour-blind help)</span></label>
    <label class="toggle"><input type="checkbox" id="sound" /><span>Sound</span></label>
    <button id="arm" class="big-btn">Arm the bomb</button>
    <div class="links">
      <a id="manual" target="_blank" rel="noopener">Print manual</a>
      <a id="print" target="_blank" rel="noopener">Print plates, cards and score sheet</a>
      <button id="newgame" class="btn ghost">New game night</button>
    </div>`;
  root.appendChild(el);
  const $ = <T extends HTMLElement>(id: string) => el.querySelector<T>(`#${id}`)!;
  const code = $<HTMLInputElement>('code');
  const arm = $<HTMLButtonElement>('arm');
  const state = { ...s };
  code.value = s.code;

  const seg = (id: string, get: () => string, set: (v: string) => void) => {
    const box = $(id);
    const paint = () => box.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === get()));
    box.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (b?.dataset.v) { set(b.dataset.v); paint(); }
    });
    paint();
  };
  seg('team', () => state.team, (v) => { state.team = v as Team; });
  seg('round', () => String(state.round), (v) => { state.round = Number(v) as Round; });
  const tags = $<HTMLInputElement>('tags');
  const sound = $<HTMLInputElement>('sound');
  tags.checked = s.colourTags;
  sound.checked = s.sound;

  const refresh = () => {
    const c = normaliseCode(code.value);
    $('check').textContent = c ? checkWord(c) : '—';
    $('code-err').textContent = c ? '' : CODE_HINT;
    arm.disabled = !c;
    const q = c ? `?code=${encodeURIComponent(c)}` : '';
    $<HTMLAnchorElement>('manual').href = `./manual.html${q}`;
    $<HTMLAnchorElement>('print').href = `./print.html${q}`;
    if (c) state.code = c;
  };
  code.addEventListener('input', refresh);
  code.addEventListener('blur', () => { const c = normaliseCode(code.value); if (c) code.value = c; });
  refresh();

  $('newgame').addEventListener('click', () => {
    if (!confirm('New code means a new manual. Print it before playing.')) return;
    const r = new Uint32Array(2);
    crypto.getRandomValues(r);
    code.value = newGameCode(r[0], r[1]);
    refresh();
  });

  arm.addEventListener('click', () => {
    if (arm.disabled) return;
    onArm({ ...state, colourTags: tags.checked, sound: sound.checked });
  });
  return el;
}
