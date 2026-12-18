// SPEC 14.1: setup screen.
import { checkWord, newGameCode, normaliseCode } from '../game/code';
import type { Round, Team } from '../game/types';
import { APP, tr } from '../i18n/app';
import { LANG_LABELS, LANGS, type Lang } from '../i18n/lang';
import type { Settings } from './settings';

/** onLang gets the new language and the form as it is now, so the screen can be redrawn without losing edits. */
export function renderSetup(root: HTMLElement, s: Settings, lang: Lang, onArm: (s: Settings) => void, onLang: (l: Lang, draft: Settings) => void) {
  const T = (k: keyof typeof APP, v?: Record<string, string | number>) => tr(APP[k], lang, v);
  const el = document.createElement('div');
  el.className = 'setup';
  el.innerHTML = `
    <div class="seg lang-seg" id="lang" role="group" aria-label="${T('language')}">
      ${LANGS.map((l) => `<button data-v="${l}" lang="${l}">${LANG_LABELS[l]}</button>`).join('')}</div>
    <header><h1>${T('title')}</h1><p>${T('tagline')}</p></header>
    <label class="field"><span>${T('gameCode')}</span>
      <div class="code-row">
        <input id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" />
        <div class="check"><small>${T('checkWord')}</small><b id="check"></b></div>
      </div>
      <small id="code-err" class="err"></small>
    </label>
    <div class="field"><span>${T('team')}</span><div class="seg" id="team">
      <button data-v="A">${T('teamName', { team: 'A' })}</button><button data-v="B">${T('teamName', { team: 'B' })}</button></div></div>
    <div class="field"><span>${T('round')}</span><div class="seg" id="round">
      <button data-v="1">1</button><button data-v="2">2</button><button data-v="3">3</button></div></div>
    <label class="toggle"><input type="checkbox" id="tags" /><span>${T('colourTags')}</span></label>
    <label class="toggle"><input type="checkbox" id="sound" /><span>${T('sound')}</span></label>
    <button id="arm" class="big-btn">${T('arm')}</button>
    <div class="links">
      <a id="manual" target="_blank" rel="noopener">${T('printManual')}</a>
      <a id="print" target="_blank" rel="noopener">${T('printSheets')}</a>
      <button id="newgame" class="btn ghost">${T('newGame')}</button>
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
  seg('lang', () => lang, (v) => {
    if (v !== lang) onLang(v as Lang, { ...state, code: code.value, colourTags: tags.checked, sound: sound.checked });
  });

  const refresh = () => {
    const c = normaliseCode(code.value);
    $('check').textContent = c ? checkWord(c) : '—';
    $('code-err').textContent = c ? '' : T('codeHint');
    arm.disabled = !c;
    const q = (c ? `?code=${encodeURIComponent(c)}&` : '?') + `lang=${lang}`;
    $<HTMLAnchorElement>('manual').href = `./manual.html${q}`;
    $<HTMLAnchorElement>('print').href = `./print.html${q}`;
    if (c) state.code = c;
  };
  code.addEventListener('input', refresh);
  code.addEventListener('blur', () => { const c = normaliseCode(code.value); if (c) code.value = c; });
  refresh();

  $('newgame').addEventListener('click', () => {
    if (!confirm(T('newGameConfirm'))) return;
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
