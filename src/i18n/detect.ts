// Browser side of the language choice: ?lang= wins, then the saved choice, then the browser language.
import { parseLang, type Lang } from './lang';

const KEY = 'arbomb:lang';

export function detectLang(search = location.search): Lang {
  const fromUrl = parseLang(new URLSearchParams(search).get('lang'));
  if (fromUrl) return fromUrl;
  try {
    const saved = parseLang(localStorage.getItem(KEY));
    if (saved) return saved;
  } catch { /* storage blocked */ }
  for (const l of navigator.languages ?? [navigator.language]) {
    const p = parseLang(l);
    if (p) return p;
  }
  return 'en';
}

export function saveLang(l: Lang) {
  try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
}
