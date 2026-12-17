// print.html?code=CODE: bomb plates, tool cards and score sheet (SPEC 25.1).
import './base.css';
import './sheets.css';
import { codeFromUrl, imagesReady, screenNote } from './common';
import { buildSheets } from './sheets';

const { code, word, note } = codeFromUrl();
document.title = `Plates, cards and score sheet · ${code}`;
const root = document.getElementById('pages')!;
root.innerHTML = screenNote([
  `<b>Plates, tool cards and score sheet for game code ${code}</b> (check word ${word}).`,
  'Print at 100% scale, margins Default, background graphics ON.',
  'Plates only need the right shape, not an exact size. If your printer scales them, the bomb just gets bigger or smaller.',
  'Print the tool card page twice, one copy per team.',
], note) + buildSheets(code, word);
void imagesReady().then(() => { document.body.dataset.ready = '1'; });
