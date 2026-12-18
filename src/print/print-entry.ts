// print.html?code=CODE&lang=LANG: bomb plates, tool cards and score sheet (SPEC 25.1).
import './base.css';
import './sheets.css';
import { detectLang } from '../i18n/detect';
import { applyLang, codeFromUrl, imagesReady, screenNote } from './common';
import { buildSheets } from './sheets';
import { S } from './strings';

const lang = detectLang();
applyLang(lang);
const { code, word, note } = codeFromUrl(location.search, lang);
document.title = `${S.docSheets[lang]} · ${code}`;
const root = document.getElementById('pages')!;
root.innerHTML = screenNote([
  S.sheetsFor(code, word, lang),
  S.printSettings[lang],
  S.platesNote[lang],
  S.cardsTwiceNote[lang],
], note, lang) + buildSheets(code, word, lang);
void imagesReady().then(() => { document.body.dataset.ready = '1'; });
