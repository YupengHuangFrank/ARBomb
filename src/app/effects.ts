// SPEC 9.3 and 19.5: DOM screen effects.
function flash(cls: string, ms: number, parent: HTMLElement = document.body) {
  const d = document.createElement('div');
  d.className = `fx ${cls}`;
  parent.appendChild(d);
  setTimeout(() => d.remove(), ms);
}

export const fx = {
  strike() {
    flash('fx-strike', 300);
    try { navigator.vibrate?.(200); } catch { /* ignore */ }
  },
  defused() { flash('fx-defused', 1400); },
  exploded(shake: HTMLElement) {
    flash('fx-white', 120);
    flash('fx-boom', 1500);
    shake.classList.add('shake');
    setTimeout(() => shake.classList.remove('shake'), 600);
  },
};
