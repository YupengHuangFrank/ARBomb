// SPEC 26.3: fake-camera fixtures for Chrome (--use-file-for-fake-video-capture).
import ffmpeg from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './lib/load-ts.mjs';

const ifMissing = process.argv.includes('--if-missing');
const outDir = join(root, 'tests', 'fixtures');
mkdirSync(outDir, { recursive: true });

const jobs = [
  {
    out: 'fake-plate-a.y4m',
    src: 'public/targets/compile/plate-a.png',
    vf: 'scale=520:-1,pad=640:480:(ow-iw)/2:(oh-ih)/2:color=0x404850,' +
      'perspective=x0=30:y0=20:x1=610:y1=40:x2=0:y2=470:x3=640:y3=450:sense=destination,format=yuv420p',
  },
  {
    out: 'fake-card-fuse.y4m',
    src: 'public/targets/compile/card-fuse.png',
    vf: 'scale=-1:400,pad=640:480:(ow-iw)/2:(oh-ih)/2:color=0x404850,' +
      'perspective=x0=10:y0=10:x1=630:y1=25:x2=0:y2=470:x3=640:y3=460:sense=destination,format=yuv420p',
  },
];

for (const j of jobs) {
  const out = join(outDir, j.out);
  if (ifMissing && existsSync(out)) { console.log('exists', j.out); continue; }
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-loop', '1', '-i', join(root, j.src), '-t', '4', '-r', '15', '-vf', j.vf, out], { stdio: 'inherit' });
  console.log('wrote', j.out);
}
