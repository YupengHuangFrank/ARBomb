// SPEC 14–15: DOM overlays above the canvas (HUD, scanning hint, ready, lost, landscape, end, error).
import type { EndReason } from '../game/engine';
import type { Round, Team } from '../game/types';
import { APP, REASON, tr } from '../i18n/app';
import { htmlLang, type Lang } from '../i18n/lang';

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};

export interface EndInfo {
  result: 'defused' | 'exploded';
  reason?: EndReason;
  score: number;
  strikes: number;
  at: number;          // wall-clock ms
  round: Round;
  team: Team;
  attempt: number;
}

export class Hud {
  el = h('div', 'hud');
  private top = h('div', 'hud-top');
  private label = h('div', 'hud-label');
  private clock = h('div', 'hud-clock', '5:00');
  private pips = h('div', 'hud-pips', '<i></i><i></i><i></i>');
  private bottom = h('div', 'hud-bottom');
  private status = h('div', 'hud-status');
  muteBtn = h('button', 'hud-btn hud-mute');
  abortBtn = h('button', 'hud-btn hud-abort', '<span></span><b></b>');
  private scan = h('div', 'scan-hint');
  private ready = h('div', 'ready-panel');
  startBtn = h('button', 'big-btn');
  private lost = h('div', 'lost-overlay', '<div class="static"></div><div class="lost-text"></div>');
  private landscape = h('div', 'landscape-overlay', '<div>Turn your phone upright</div>');
  private message = h('div', 'center-msg');
  end = h('div', 'end-screen');

  private T: (k: keyof typeof APP, v?: Record<string, string | number>) => string;

  constructor(root: HTMLElement, readonly lang: Lang = 'en') {
    this.T = (k, v) => tr(APP[k], lang, v);
    this.abortBtn.querySelector('span')!.textContent = this.T('holdToAbort');
    this.startBtn.textContent = this.T('startBtn');
    this.lost.querySelector('.lost-text')!.textContent = this.T('plateLost');
    this.top.append(this.label, this.clock, this.pips);
    this.bottom.append(this.muteBtn, this.status, this.abortBtn);
    this.ready.append(h('div', 'ready-text'), this.startBtn);
    this.el.append(this.top, this.bottom, this.scan, this.ready, this.lost, this.landscape, this.message, this.end);
    root.appendChild(this.el);
    this.setVisible({});
  }

  setVisible(v: { bars?: boolean; scan?: boolean; ready?: boolean; lost?: boolean; landscape?: boolean; message?: string | null; end?: boolean }) {
    this.top.hidden = !v.bars;
    this.bottom.hidden = !v.bars;
    this.scan.hidden = !v.scan;
    this.ready.hidden = !v.ready;
    this.lost.hidden = !v.lost;
    this.landscape.hidden = !v.landscape;
    this.message.hidden = !v.message;
    if (v.message) this.message.textContent = v.message;
    this.end.hidden = !v.end;
  }

  setLabel(round: Round, team: Team, attempt: number) {
    this.label.textContent = this.T('hudLabel', { round, team }) + (attempt > 1 ? this.T('hudTry', { n: attempt }) : '');
  }

  setClock(text: string, visible: boolean, urgent: boolean) {
    if (this.clock.textContent !== text) this.clock.textContent = text;
    this.clock.style.visibility = visible ? 'visible' : 'hidden';
    this.clock.classList.toggle('urgent', urgent);
  }

  setStrikes(n: number) {
    [...this.pips.children].forEach((p, i) => p.classList.toggle('on', i < n));
  }

  setStatus(text: string) { if (this.status.textContent !== text) this.status.textContent = text; }
  setMuted(m: boolean) { this.muteBtn.textContent = m ? '🔇' : '🔊'; this.muteBtn.setAttribute('aria-label', this.T(m ? 'unmute' : 'mute')); }

  private scanKey = '';
  setScanHint(team: Team, tips: boolean) {
    // Called every frame while scanning: only touch the DOM when the content changes.
    const key = `${team}:${tips}`;
    if (key === this.scanKey) return;
    this.scanKey = key;
    const T = this.T;
    this.scan.innerHTML = `<div class="frame"></div><p>${T('scanHint', { team })}</p>` +
      (tips ? `<ul><li>${T('tipLight')}</li><li>${T('tipFlatten')}</li><li>${T('tipGlare')}</li><li>${T('tipRival')}</li></ul>` : '');
  }

  setReady(round: Round, n: number, team: Team) {
    this.ready.querySelector('.ready-text')!.textContent = this.T('ready', { round, n, team });
  }

  setAbortProgress(p: number) {
    (this.abortBtn.querySelector('b') as HTMLElement).style.width = `${Math.round(p * 100)}%`;
  }

  showEnd(info: EndInfo, buttons: { next: () => void; retry: () => void; setup: () => void }) {
    const T = this.T;
    const time = new Date(info.at).toLocaleTimeString(htmlLang(this.lang), { hour12: false });
    const ok = info.result === 'defused';
    this.end.className = `end-screen ${ok ? 'won' : 'lost'}`;
    this.end.innerHTML = `
      <div class="end-card">
        <div class="end-title">${T(ok ? 'defusedTitle' : 'boomTitle')}</div>
        <div class="end-sub">${T('endSub', { round: info.round, team: info.team })}${info.attempt > 1 ? T('hudTry', { n: info.attempt }) : ''}</div>
        ${ok ? '' : `<div class="end-reason">${tr(REASON[info.reason ?? 'time'], this.lang)}</div>`}
        <div class="end-score"><span>${T('score')}</span><b data-test="score">${info.score}</b></div>
        <div class="end-row"><span>${T('strikes')}</span><b>${info.strikes}</b></div>
        <div class="end-row"><span>${T(ok ? 'defusedAt' : 'endedAt')}</span><b>${time}</b></div>
        <p class="end-note">${T('endNote')}</p>
        <div class="end-buttons">
          ${info.round < 3 ? `<button class="big-btn" data-act="next">${T('nextRound')}</button>` : ''}
          <button class="btn" data-act="retry">${T('retry')}</button>
          <button class="btn ghost" data-act="setup">${T('backToSetup')}</button>
        </div>
      </div>`;
    this.end.querySelector('[data-act="next"]')?.addEventListener('click', buttons.next);
    this.end.querySelector('[data-act="retry"]')!.addEventListener('click', () => {
      if (confirm(T('retryConfirm'))) buttons.retry();
    });
    this.end.querySelector('[data-act="setup"]')!.addEventListener('click', buttons.setup);
  }

  destroy() { this.el.remove(); }
}

export function showError(root: HTMLElement, message: string, reload: boolean, back?: () => void, lang: Lang = 'en') {
  const T = (k: keyof typeof APP) => tr(APP[k], lang);
  const e = h('div', 'error-screen', `<div class="end-card"><div class="end-title">${T('cantStart')}</div><p></p></div>`);
  e.querySelector('p')!.textContent = message;
  const card = e.firstElementChild!;
  if (reload) {
    const b = h('button', 'big-btn', T('reload'));
    b.onclick = () => location.reload();
    card.appendChild(b);
  }
  if (back) {
    const b = h('button', 'btn ghost', T('backToSetup'));
    b.onclick = () => { e.remove(); back(); };
    card.appendChild(b);
  }
  root.appendChild(e);
  return e;
}
