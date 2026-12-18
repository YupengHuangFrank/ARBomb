import './app/styles.css';
import { Game } from './app/game';
import { renderSetup } from './app/setup';
import { loadAttempt, loadSettings, saveSettings, type Settings } from './app/settings';
import { normaliseCode } from './game/code';
import type { Round, Team } from './game/types';
import { APP } from './i18n/app';
import { detectLang, saveLang } from './i18n/detect';
import { htmlLang, type Lang } from './i18n/lang';
import { installTestHooks } from './test-hooks';

const params = new URLSearchParams(location.search);
const flags = { sim: params.get('sim') === '1', test: params.get('test') === '1', debug: params.get('debug') === '1' };
const root = document.getElementById('app')!;
let game: Game | null = null;
let setupEl: HTMLElement | null = null;
let firstSetup = true;
let lang: Lang = detectLang();

function applyLang() {
  document.documentElement.lang = htmlLang(lang);
  document.title = APP.title[lang];
}
applyLang();

function settingsFromUrl() {
  const s = loadSettings();
  const code = normaliseCode(params.get('code') ?? '');
  if (code) s.code = code;
  const team = params.get('team')?.toUpperCase();
  if (team === 'A' || team === 'B') s.team = team as Team;
  const round = Number(params.get('round'));
  if (round === 1 || round === 2 || round === 3) s.round = round as Round;
  return s;
}

function showSetup(draft?: Settings) {
  game = null;
  setupEl?.remove();
  const initial = draft ?? (firstSetup ? settingsFromUrl() : loadSettings());
  firstSetup = false;
  const onLang = (l: Lang, d: Settings) => {
    lang = l;
    saveLang(l);
    applyLang();
    showSetup(d);
  };
  setupEl = renderSetup(root, initial, lang, (s) => {
    saveSettings(s);
    setupEl?.remove();
    setupEl = null;
    game = new Game(root, { ...s, attempt: loadAttempt(s.code, s.team, s.round), ...flags, lang }, () => showSetup());
    if (flags.debug) {
      game.debugEl = document.createElement('pre');
      game.debugEl.className = 'debug';
      root.appendChild(game.debugEl);
    }
    void game.arm();
  }, onLang);
}
if (flags.test) installTestHooks(() => game, () => (document.getElementById('arm') as HTMLButtonElement | null)?.click());
showSetup();
