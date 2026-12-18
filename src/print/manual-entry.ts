// manual.html?code=CODE&lang=LANG: the Expert manual (SPEC 25.2) in English or Chinese.
import './base.css';
import './manual.css';
import { detectLang } from '../i18n/detect';
import { applyLang, codeFromUrl, imagesReady, screenNote } from './common';
import { buildManual, manualPages, manualToc, roleRanges } from './manual';
import { S } from './strings';

const lang = detectLang();
applyLang(lang);
const { code, word, note } = codeFromUrl(location.search, lang);
document.title = `${S.docManual[lang]} · ${code}`;
const ranges = roleRanges(manualPages(code, lang));
const root = document.getElementById('pages')!;
root.innerHTML = screenNote([
  S.manualFor(code, word, lang),
  S.printSettings[lang],
  S.manualCopies(ranges.reader, ranges.toolkeeper, lang),
  S.phoneOk[lang],
], note, lang) + manualToc(lang) + buildManual(code, word, lang);
void imagesReady().then(() => { document.body.dataset.ready = '1'; });
