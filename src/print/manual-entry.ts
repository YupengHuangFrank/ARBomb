// manual.html?code=CODE: the six-page Expert manual (SPEC 25.2).
import './base.css';
import './manual.css';
import { codeFromUrl, imagesReady, screenNote } from './common';
import { buildManual } from './manual';

const { code, word, note } = codeFromUrl();
document.title = `Expert manual · ${code}`;
const root = document.getElementById('pages')!;
root.innerHTML = screenNote([
  `<b>Expert manual for game code ${code}</b> (check word ${word}).`,
  'Print at 100% scale, margins Default, background graphics ON.',
  'Print it twice, one copy per team. Pages 1 to 3 go to the Reader, pages 4 to 6 to the Toolkeeper.',
], note) + buildManual(code, word);
void imagesReady().then(() => { document.body.dataset.ready = '1'; });
