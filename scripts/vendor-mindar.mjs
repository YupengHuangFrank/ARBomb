// Vendors mind-ar@1.2.5 dist files without installing the npm package (its
// `canvas` dependency is a native module that breaks on Windows). SPEC section 5.
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'vendor', 'mind-ar');
const FILES = {
  'mindar-image-three.prod.js': '29c8bd077a2b3777ee48a07575004acd947f18f03bf054ce28a21d454ea26f4f',
  'mindar-image.prod.js': 'a21eef9a98ed73aee589a219b35e580c50b501c6f50f88d6eed16dcef9b8dec2',
  'controller-mGt1s8dJ.js': '98a90806c01077a46fc5a3daddc6441ac9d61c5b85b3cc09d3f0b2087d228713',
  'ui-fBadYuor.js': 'aed9538fec28fecfb0a564da48fbf053ac2549d3314746e67182d381b3a24c31',
};
const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');

const tmp = mkdtempSync(join(tmpdir(), 'mindar-'));
try {
  console.log('Packing mind-ar@1.2.5 in', tmp);
  execSync('npm pack mind-ar@1.2.5 --silent', { cwd: tmp, stdio: ['ignore', 'pipe', 'inherit'] });
  const tgz = readdirSync(tmp).find((f) => f.endsWith('.tgz'));
  if (!tgz) throw new Error('npm pack produced no tarball');
  execSync(`tar -xzf "${tgz}"`, { cwd: tmp, stdio: 'inherit' });
  const pkg = join(tmp, 'package');
  mkdirSync(outDir, { recursive: true });
  let bad = 0;
  for (const [name, expected] of Object.entries(FILES)) {
    const src = join(pkg, 'dist', name);
    if (!existsSync(src)) throw new Error(`Missing ${name} in the mind-ar package`);
    const got = sha(src);
    if (got !== expected) {
      console.error(`SHA-256 MISMATCH for ${name}\n  expected ${expected}\n  got      ${got}`);
      bad++;
      continue;
    }
    copyFileSync(src, join(outDir, name));
    console.log('ok  ', name);
  }
  copyFileSync(join(pkg, 'LICENSE'), join(outDir, 'LICENSE'));
  console.log('ok   LICENSE');
  if (bad) {
    console.error(`${bad} file(s) failed verification. Nothing trustworthy was vendored for them.`);
    process.exit(1);
  }
  console.log('MindAR vendored into', outDir);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
