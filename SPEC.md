# AR Bomb Defusal: Build Spec

This file is the single source of truth for building the game. Every decision a builder would normally have to guess has been made here. If something is genuinely not covered, pick the simplest option consistent with this spec, implement it, and log it in `DECISIONS.md` (see section 0).

Tested facts this spec relies on (verified on 2026-12-17):

- `mind-ar@1.2.5` (latest, Jan 2024) works when its `dist/` files are vendored into a Vite 5 project with `three@0.160.1`.
- MindAR's `mindar-image-three.prod.js` imports `sRGBEncoding` from `three`. That export was removed in three r162, so **three must stay at 0.160.1 or 0.161.x**.
- MindAR's target compiler runs headless in Google Chrome via Playwright (3 targets compiled in about 25 s on a 2-core machine).
- Chrome's fake camera (`--use-file-for-fake-video-capture`) fed with an ffmpeg-made video of the plate art makes MindAR find the target in 1 to 3 s. That makes automated tracking tests possible without a phone.
- In a MindAR anchor's local space, **1 unit = the target image's width**, the origin is the image centre, +X is image-right, +Y is image-up, +Z points out of the paper toward the camera. The camera sits at the scene origin looking down −Z.

---

## 0. Ground rules for the builder

1. Precedence: this SPEC > the design doc > anything else. The design doc is background only.
2. `DECISIONS.md` at the repo root logs every choice not covered here, one line each: date, section, decision, reason.
3. Game logic (`src/game/`) is pure TypeScript: no DOM, no three.js, no `Math.random`, no `Date`. It is the most important code in the project and must be covered by unit tests.
4. The `CLASSIC-00` game code reproduces the design doc's rules exactly. Its test vectors (section 26) must always pass.
5. Never install `mind-ar` from npm. Its dependency `canvas` is a native module that often fails to build on Windows. Use the vendoring script (section 5).

---

## 1. Product summary

A web page for phones. Two teams of three race to defuse their own bomb. In each team the **Defuser** points a phone at a printed **bomb plate** and sees a 3D bomb on it; the two **Experts** (Reader and Toolkeeper) hold a printed manual and never see the screen. Everyone can talk. A game is 3 rounds of 5 minutes. The **game code** seeds everything, so both phones and the printed manual agree without any server.

## 2. Non-goals (do not build)

- No networking, accounts, server, analytics or leaderboards.
- No "jam" rule between teams and no "peek alarm" (both were open questions; they are out of scope).
- No front camera, no A4 paper (Letter only). Languages: English, Simplified Chinese, Traditional Chinese (section 31). Portrait and landscape are both supported (17.9).
- No app-store app. It is a static website.
- No face tracking, no world tracking (SLAM). Image tracking only.

## 3. Tech stack (pinned)

| Package | Version | Notes |
| --- | --- | --- |
| Node.js | 20 LTS or 22 LTS | Windows, macOS and Linux all supported |
| vite | 5.4.21 | Multi-page build |
| typescript | 5.9.3 | `strict: true` |
| three | **0.160.1 exactly** | MindAR needs `sRGBEncoding` (removed in r162) |
| @types/three | 0.160.0 | |
| mind-ar | 1.2.5, **vendored** (not an npm dependency) | Four files from `dist/` + LICENSE |
| @vitejs/plugin-basic-ssl | 1.2.0 | HTTPS dev server so phones on the LAN get camera access |
| vitest | 2.1.9 | Unit tests |
| @playwright/test | 1.66.0 | E2E tests; uses the installed Google Chrome (`channel: 'chrome'`), falling back to bundled Chromium |
| @resvg/resvg-js | 2.6.2 | Rasterises generated SVG art to PNG (prebuilt binaries for Windows) |
| ffmpeg-static | 5.3.0 | Makes fake-camera videos for tracking tests |

Pin exact versions in `package.json` (no `^`). Commit `package-lock.json`.

Vendored MindAR files (`vendor/mind-ar/`), with their SHA-256 for verification:

| File | SHA-256 |
| --- | --- |
| mindar-image-three.prod.js | 29c8bd077a2b3777ee48a07575004acd947f18f03bf054ce28a21d454ea26f4f |
| mindar-image.prod.js | a21eef9a98ed73aee589a219b35e580c50b501c6f50f88d6eed16dcef9b8dec2 |
| controller-mGt1s8dJ.js | 98a90806c01077a46fc5a3daddc6441ac9d61c5b85b3cc09d3f0b2087d228713 |
| ui-fBadYuor.js | aed9538fec28fecfb0a564da48fbf053ac2549d3314746e67182d381b3a24c31 |
| LICENSE | (MIT, copied from the package root) |

Imports:

```ts
// @ts-expect-error vendored JS without types
import { MindARThree } from '../../vendor/mind-ar/mindar-image-three.prod.js';
// @ts-expect-error vendored JS without types
import { Compiler } from '../../vendor/mind-ar/mindar-image.prod.js';
```

Write a small `src/ar/mindar.d.ts` declaring the parts used (`MindARThree` constructor options, `addAnchor`, `start`, `stop`, `renderer`, `scene`, `camera`; `Compiler.compileImageTargets`, `exportData`) and import through it instead of `@ts-expect-error` once it exists.

The AR bundle is about 2.5 MB (480 kB gzipped). Load it with a dynamic `import()` only when the player taps **Arm**, so the setup screen loads instantly.

## 4. Repository layout

```
/
  index.html                 game app (setup, AR, HUD, end screens)
  manual.html                printable manual (6 portrait pages) for a game code
  print.html                 printable plates, tool cards, score sheet (landscape)
  tools/compile-targets.html dev-only page used by scripts/compile-targets.mjs
  SPEC.md  CLAUDE.md  DECISIONS.md  README.md
  vendor/mind-ar/            vendored MindAR files + LICENSE (committed, so CI and fresh clones never need to vendor)
  art/                       generated SVG sources (committed)
  public/
    targets/targets.mind     compiled targets (committed)
    targets/compile/*.png    compile-size PNGs (committed)
    print/*.png              print-size PNGs (committed)
    models/                  optional bomb.glb (section 30)
  src/
    game/                    PURE logic: rng, code, edgework, layout, modules, rules, twists, timer, score
    app/                     state machine, screens, HUD, settings, persistence
    ar/                      MindAR wrapper, sim tracker, pose utils, gravity/tilt
    render/                  three.js bomb builder, module views, effects, textures
    audio/                   WebAudio synth
    print/                   manual pages, plates, cards, score sheet, SVG diagram builders
    test-hooks.ts            window.__game API (only when ?test=1)
  scripts/
    vendor-mindar.mjs  gen-art.mjs  compile-targets.mjs  make-fake-camera.mjs
  tests/
    unit/                    vitest
    e2e/                     playwright
  blender/                   optional (section 30)
  .github/workflows/pages.yml
```

## 5. npm scripts

| Script | Does |
| --- | --- |
| `npm run dev` | `vite --host` with basic-ssl. Phone on the same Wi-Fi opens `https://<PC-LAN-IP>:5173` and accepts the certificate warning once. |
| `npm run build` | `tsc --noEmit && vite build` (inputs: index, manual, print) |
| `npm run preview` | `vite preview --host` (HTTPS) |
| `npm test` | vitest run (unit) |
| `npm run test:e2e` | playwright test (sim mode + fake-camera tracking) |
| `npm run vendor:mindar` | `node scripts/vendor-mindar.mjs`: runs `npm pack mind-ar@1.2.5` in a temp dir, extracts with `tar` (built into Windows 10+), copies the 4 files + LICENSE, then verifies SHA-256. Fails loudly on mismatch. |
| `npm run art` | `node scripts/gen-art.mjs`: writes SVGs to `art/`, compile PNGs and print PNGs to `public/` |
| `npm run targets` | `node scripts/compile-targets.mjs`: starts a Vite server, opens `tools/compile-targets.html` in headless Chrome, compiles the 8 targets **in the order of section 16.1**, writes `public/targets/targets.mind` |
| `npm run fakecam` | `node scripts/make-fake-camera.mjs`: builds `tests/fixtures/fake-plate-a.y4m` and `fake-card-fuse.y4m` with ffmpeg-static |

Headless compile uses Chrome flags `--use-gl=swiftshader --enable-unsafe-swiftshader`. Timeout 10 minutes.

## 6. Units and coordinate systems

- **Plate space** (anchor local space): 1 unit = plate target width = 10 in = 254 mm. The target is 4:3, so it spans x ∈ [−0.5, 0.5], y ∈ [−0.375, 0.375]. +Y = toward the plate's **back** edge, −Y = **front** edge (the Defuser's side), +X = right, +Z = up out of the paper.
- **Bomb space** = plate space, with the bomb centred on the origin and its base on z = 0.
- **Camera space** = three.js camera frame (MindAR keeps the camera at the origin; anchors move).
- **Device frame** (DeviceMotion): x = screen right, y = screen up, z = out of the screen toward the user. DeviceMotion reports in the device's natural (portrait) frame; the camera frame follows the screen, so device vectors are turned into it by the screen orientation angle (17.2). In portrait, device frame = camera frame. (Verified: MindAR maps image-up to camera +Y. The device-to-camera mapping is the standard one for a portrait rear camera, and section 17.5's runtime sign check catches browsers that report inverted values.)
- Frequencies are stored as **integer hundredths** (3.40 → 340). Never use floats for rule answers.
- Times inside game logic are integer milliseconds.

## 7. Determinism

All randomness in game logic comes from string keys. Reference implementation (copy exactly; tests depend on it):

```ts
export function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}
export type Rng = () => number; // [0, 1)
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rngFor = (key: string): Rng => mulberry32(hash32(key));
export const int = (r: Rng, n: number) => Math.floor(r() * n);           // 0..n-1
export const pick = <T>(r: Rng, xs: readonly T[]) => xs[int(r, xs.length)];
export function shuffle<T>(r: Rng, xs: readonly T[]): T[] {             // Fisher-Yates from the end
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = int(r, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function weighted<T>(r: Rng, items: readonly [T, number][]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let x = r() * total;
  for (const [v, w] of items) { if ((x -= w) < 0) return v; }
  return items[items.length - 1][0];
}
```

Seed keys (`CODE` is the normalised game code, `T` is `A` or `B`, `R` is 1 to 3, `N` is the attempt number):

| Purpose | Key |
| --- | --- |
| Rule set for module M | `CODE|rules|M` (e.g. `FROST-27|rules|wires`) |
| Round module set | `CODE|modules|R` (shared by both teams) |
| Round twists | `CODE|twists` |
| Check word | `CODE|check` |
| Bomb component C | `CODE|bomb|T|R|N|C`, C ∈ `serial, batteries, indicators, layout, wires, keypad, pulse, gyro, toollock` |

Each component draws from its own RNG, so changing one component's generation never changes the others.

## 8. Game code, check word, attempts

- Format: `^[A-Z]{3,8}-[0-9]{2}$`. Input is normalised: trim, uppercase, and a missing dash is inserted before the final two digits (`frost27` → `FROST-27`). Anything else shows "Codes look like FROST-27".
- `CLASSIC-00` is special: it uses the design doc's fixed rules and fixed twists (sections 11 and 12). Bombs are still generated from the seed keys.
- "New game night" generates a code with `crypto.getRandomValues`: a word from `CODE_WORDS` + two digits, never `CLASSIC-00`. It warns: "New code means a new manual. Print it before playing."
- **Check word**: `pick(rngFor(CODE|check), CHECK_WORDS)`. Shown on the setup screen, the score sheet and every manual page, so the table can confirm everyone uses the same code.
- **Attempt**: default 1. "Same round, new bomb" on the end screen increments it (with a confirmation). The attempt number appears in the HUD as `R2 · A · try 2` when > 1.

## 9. Rounds, timer, strikes, scoring

### 9.1 Module sets per round (shared by both teams)

Pool: `wires, keypad, pulse, gyro, toollock`. Using `r = rngFor(CODE|modules|R)`:

- Round 1 (3 modules): `wires`, `keypad`, plus `pick(r, [pulse, gyro, toollock])`.
- Round 2 (4 modules): `wires`, plus the first 3 of `shuffle(r, [keypad, pulse, gyro, toollock])`.
- Round 3 (5 modules): all five.

### 9.2 Timer

- 300 000 ms per round, all rounds.
- Clock rate: 1.0 with 0 strikes, 1.25 after the first strike, 1.5 after the second. The third strike explodes the bomb immediately.
- Remaining time is computed, never decremented: `remaining = 300000 − Σ(segment duration × rate)`, where segments are split at strike timestamps. Wall-clock based (`Date.now()`), so backgrounding the tab or locking the phone does **not** pause the clock.
- Display `m:ss`, rounded **down** to whole seconds. At 0 the bomb explodes with reason "time".
- Last 30 seconds: timer digits blink at 2 Hz and the tick sound doubles.

### 9.3 Strikes

A strike: increments `strikes`, records the timestamp, plays the buzz, vibrates 200 ms (`navigator.vibrate`, if present), flashes the screen edges red for 300 ms, and lights one red strike LED on the timer module. A strike never resets the progress of other modules.

### 9.4 Scoring (shown on the end screen; recorded by hand on the score sheet)

- Defused: score = whole seconds remaining at the moment the last module is solved.
- Exploded (strikes, time or abort): score 0.
- First team to defuse in a round: +30, judged by the players. The end screen shows the wall-clock time of the defuse (`Defused at 21:43:07`) to settle disputes.
- Tie after 3 rounds: fewer total strikes wins; still tied → shared win.

## 10. Bomb generation

`generateBomb(code, team, round, attempt, ruleSet, moduleSet) → Bomb`. Pure, deterministic.

### 10.1 Edgework

- **Serial**: 6 characters. Characters 1 to 5 drawn uniformly from `ABCDEFGHJKLMNPQRSTUVWXZ0123456789` (no I, O or Y). Character 6 is a digit 0 to 9. Vowels are exactly **A, E, U**. "Last digit" = character 6. 0 counts as even.
- **Batteries**: total from `weighted([[0,10],[1,20],[2,30],[3,25],[4,15]])`. Each battery goes left or right with 50% chance, max 3 per side (if a side is full, the battery goes to the other side).
- **Indicators**: both `ICE` (left) and `VOX` (right) are always present on the front face. Each is lit with 50% chance.

### 10.2 Layout

Six slots on the top face, numbered: 0 back-left, 1 back-centre, 2 back-right, 3 front-left, 4 front-centre, 5 front-right.

- Slot 4 is always the timer.
- `pulse`, if present, goes in slot 2 or 5 (chosen randomly), so its hood opens toward +X with nothing blocking it.
- The other modules fill the remaining slots in random order; leftover slots get a blank cover.

## 11. Modules

Each module has: **bomb data** (generated per bomb), **rule data** (per game code), an **answer function** `answer(bomb, rules, twist)`, interaction, visuals, and strike/solve behaviour. All answer functions live in `src/game/` and take the effective edgework (after twists, section 12).

Every module has a status LED in its back-right corner: dark until solved, then green.

### 11.1 Wires

**Bomb data**: `n` ∈ {3, 4, 5} (uniform); colours each uniform from `red, blue, yellow, white, black`. Re-roll the whole set if all wires are the same colour. Wires run front-to-back across the module and are numbered **left to right as seen from the front** (from −X to +X).

**Rule data**: for each n, `[check1, check2, otherwise]`. A check is `{ conds: Cond[1..2], action }`, where all conds must hold.

Cond types (text templates in brackets):

| Cond | Text | Guarantees colour present? |
| --- | --- | --- |
| `hasColor(c)` | there is at least one {c} wire | c |
| `exactly(c, k)`, k ∈ {1, 2} | there is exactly one {c} wire / there are exactly two {c} wires | c |
| `noColor(c)` | there are no {c} wires | no |
| `firstIs(c)` | the first wire is {c} | c |
| `lastIs(c)` | the last wire is {c} | c |
| `firstLastSame` | the first and last wires are the same colour | no |
| `moreThan(a, b)` | there are more {a} wires than {b} wires | a |
| `serialEven` / `serialOdd` | the serial number's last digit is even / odd | no |
| `serialVowel` / `serialNoVowel` | the serial number contains / does not contain a vowel (A, E or U) | no |
| `batteriesAtLeast(k)`, k ∈ {1, 2, 3} | the bomb has {k} or more batteries | no |
| `lit(L)` / `unlit(L)`, L ∈ {ICE, VOX} | the {L} light is lit / unlit | no |

Action types:

| Action | Text | Valid when |
| --- | --- | --- |
| `pos(k)` | cut the {ordinal} wire (n = 3 and k = 2 renders "cut the middle wire") | k ≤ n |
| `last` | cut the last wire | always |
| `firstOf(c)` / `lastOf(c)` | cut the first / last {c} wire | the check's conds guarantee c |
| `secondOf(c)` | cut the second {c} wire | the check contains `exactly(c, 2)` |
| `lastNot(c)` | cut the last wire that is not {c} | otherwise-clause only (bombs are never monochrome) |

Manual text: "If {cond} and {cond}, {action}." then "Otherwise, if …", then "Otherwise, {action}."

**CLASSIC-00 rules** (from the design doc):

- n = 3: [`hasColor(yellow)` + `serialEven` → `firstOf(yellow)`], [`firstLastSame` → `pos(2)`], otherwise `pos(1)`.
- n = 4: [`exactly(black, 2)` → `secondOf(black)`], [`batteriesAtLeast(2)` + `noColor(white)` → `pos(3)`], otherwise `lastNot(red)`.
- n = 5: [`serialVowel` + `lastIs(blue)` → `pos(4)`], [`moreThan(yellow, blue)` → `firstOf(yellow)`], otherwise `pos(2)`.

Measured fire rates of the classic rules with this generator (200 000 bombs): n=3: 25% / 13% / 62%; n=4: 16% / 22% / 62%; n=5: 8% / 35% / 57%. The classic set is exempt from the balance window in section 13.

**Answer**: evaluate checks in order on the (possibly twisted) wire list; return the 1-based position in the **displayed** left-to-right order.

**Interaction**: tap a wire to cut it (tap rules, section 18). Cutting the correct wire solves the module. Cutting a wrong wire is a strike; that wire stays cut and the module stays unsolved. Cut wires cannot be tapped again.

**Visuals**: module plate 0.25 × 0.23. Wires are tubes (radius 0.009) bowed upward 0.03, spaced evenly across x (spacing = 0.21 / (n + 1)), running y from −0.08 to +0.08. Each wire gets an invisible hit cylinder of radius 0.45 × spacing. Cut = the tube splits into two halves that droop and separate by 0.015, with a small spark sprite.

### 11.2 Glyph keypad

**Glyphs** (12, fixed shapes and names; SVG paths in Appendix B): Waves, Comb, Fork, Crown, Spiral, Anchor, Ladder, Kite, Bowtie, Star, Eye, Moon.

**Bomb data**: 4 distinct glyphs (shuffle the 12, take 4) placed on a 2 × 2 key grid in random order.

**Rule data**: a number 1 to 12 for each glyph (a permutation), plus a **reversal indicator** L ∈ {ICE, VOX}.
Manual text: "Press the keys from the lowest number to the highest. If the {L} light is lit, press them from highest to lowest."

**CLASSIC-00**: Waves 1, Comb 2, Fork 3, Crown 4, Spiral 5, Anchor 6, Ladder 7, Kite 8, Bowtie 9, Star 10, Eye 11, Moon 12; L = VOX.

**Answer**: the 4 glyphs sorted by number, ascending or descending per rule, then flipped once more if the twist is `REVERSE_KEYPAD`.

**Interaction**: tap keys. The correct next key lights green and stays pressed. A wrong key is a strike; it flashes red for 400 ms, and progress so far is kept. All 4 correct → solved.

**Visuals**: 4 keys (0.09 × 0.09 × 0.02, gap 0.015) with the glyph drawn as a black stroke on an ivory CanvasTexture (256 px, stroke 10 px on the 100-unit grid). Keys depress 0.006 when pressed.

### 11.3 Pulse light

**Bomb data**: one sequence from the rule table (uniform).

**Rule data**: a table of 8 three-colour sequences over `red, blue, white` (no single-colour sequences such as red-red-red), each mapped to a frequency from {310, 325, 340, 355, 370, 385, 400, 415} (a permutation). Plus a battery modifier: threshold k ∈ {2, 3, 4} and add ∈ {10, 15, 20}.
Manual text: "Find the sequence. Set the dial to its frequency. If the bomb has {k} or more batteries, add {add/100} first. Press SEND."

**CLASSIC-00**: red-red-blue 310, red-blue-blue 325, blue-white-red 340, white-white-blue 355, blue-red-white 370, red-white-white 385, white-blue-red 400, blue-blue-white 415; k = 3, add = 15.

**Answer**: table value + (effective batteries ≥ k ? add : 0). Max possible is 435.

**Blink timing**: colour 1 on for 600 ms, off for 200 ms, colour 2 on for 600, off for 200, colour 3 on for 600, then dark for 1600 ms, repeating. The long dark gap marks the start, so there is no ambiguity about where the sequence begins.

**Hood**: the lamp (sphere, radius 0.018) sits inside a box hood (0.075 × 0.075 × 0.06) in the module's back half that is closed on every side except +X. Use real geometry with depth testing; no special-casing. From the Defuser's starting seat the lamp cannot be seen.

**Dial and buttons** (front half of the module): a display shows the current value as `3.40`. It starts at 300 and ranges 300 to 460 in steps of 5. Left and right arrow buttons step it down or up; holding a button repeats at 8 steps per second after 400 ms. **SEND** submits. A wrong value is a strike, and the dial keeps its value. The right value solves the module, and the lamp turns solid green.

### 11.4 Gyro level

**Bomb data**: a ring layout. Three rings coloured blue, yellow and red sit at distance 0.55 from the dish centre (dish radius = 1 in dish units), 120° apart, with a random rotation offset and a random colour order.

**Rule data**: three battery buckets (0–1, 2–3, 4). Each bucket holds a list of steps `{ring, holdSec}`. Buckets 0–1 and 2–3 have 1 step, with hold ∈ {4, 5, 6, 7, 8}. Bucket 4 has 2 steps with different rings, each with hold ∈ {4, 5}.
Manual text: a 3-row table.

**CLASSIC-00**: 0–1 → blue 5 s; 2–3 → yellow 8 s; 4 → red 5 s, then blue 5 s.

**Interaction**:
1. The bubble is locked at the centre until the Defuser taps the module's **START** button. This prevents strikes while the team is still reading.
2. After START, physics runs (section 17). The Defuser tilts the **phone** (the paper stays flat). The bubble rolls toward the low side, like a marble in a bowl: the further the tilt from the pose held at START, the further from the centre it rests.
3. "In ring" means the bubble centre is within 0.14 of the ring centre (ring radius 0.20 minus bubble radius 0.06).
4. The hold timer counts only while the bubble is in the current step's ring. Leaving the ring resets it to 0. A progress arc around the ring shows hold progress.
5. Completing a step blinks the LED once and advances to the next step. Completing all steps solves the module.
6. Rolling off the dish (|p| > 1) is a strike. The bubble resets to the centre with velocity 0, the hold timer resets, and there is a 1.0 s grace period with no further off-dish strikes. The module stays started.
7. While the plate is lost (section 16.3), physics and the hold timer **pause**. They do not reset.

**Visuals**: dish = shallow cylinder (radius 0.085 in plate units) with a glass top; the START button (0.05 × 0.035) sits in the module's front-left corner. Rings are torus outlines in their colours, and the bubble is a white emissive sphere.

### 11.5 Tool lock

**Bomb data**: padlock icon from {bolt, drop, eye} (uniform).

**Rule data**: a **column indicator** L ∈ {ICE, VOX}, and a 3 × 2 grid (icon × L lit / L unlit) assigned the 6 tools as a permutation. The 6 tools are Fuse, Magnet, Torch, Key, Scanner, Cutter.

**CLASSIC-00**: L = ICE. bolt: lit → Fuse, unlit → Magnet. drop: lit → Torch, unlit → Key. eye: lit → Scanner, unlit → Cutter.

**Interaction**: the Defuser holds a printed tool card in view of the camera. A card counts as presented when its target has been tracked continuously for 1.0 s while the round is playing and the tool lock is present and unsolved. Each presentation is evaluated once. The same card is ignored until it has been out of view for at least 0.5 s. The plate does not need to be visible at the same time.

- Correct tool: its 3D model appears on the card for 1.5 s, the padlock shackle lifts, the panel slides open, and the module is solved.
- Wrong tool: strike. Its 3D model appears greyed out with a red X for 1.0 s.
- Cards shown when no tool lock is on the bomb, or after it is solved, are ignored (no strike).

**Visuals**: a metal panel with a padlock (box body plus torus shackle). The icon is drawn on the padlock body via a CanvasTexture. Tool models are simple primitives built in code: Fuse (cylinder with end caps), Magnet (U-shaped half torus, red with grey tips), Torch (cylinder with a cone and a glowing lens), Key (ring, shaft and two teeth), Scanner (box with a red emissive line), Cutter (two crossed boxes with a pivot).

## 12. Twists

Twists change how rules are evaluated for one round. They are printed only on the Expert pages.

| Id | Manual text | Effect in code |
| --- | --- | --- |
| `COUNT_FROM_RIGHT` | Wires: count positions from the RIGHT. The first wire is the rightmost one. | Wire rules are evaluated on the reversed list; the answer is mapped back to the displayed left-to-right position. |
| `SWAP_LIGHTS` | Every rule that mentions ICE means VOX, and every rule that mentions VOX means ICE. | Swap the lit states of ICE and VOX in the effective edgework. |
| `BATTERY_DRAIN` | Count one battery fewer than you see (never below 0). | Effective batteries = max(0, actual − 1). |
| `REVERSE_KEYPAD` | Keypad: press in the opposite order from what the rule says. | Flip the keypad's final order. |

Selection with `r = rngFor(CODE|twists)`: round 1 has no twist. The round 2 twist is `pick(r, applicable(round2Modules))`. The round 3 twist is `pick(r, applicable(round3Modules) minus the round 2 twist)`. `REVERSE_KEYPAD` is applicable only if the round contains the keypad; the others are always applicable.
**CLASSIC-00**: round 2 = `COUNT_FROM_RIGHT`, round 3 = `SWAP_LIGHTS`.

The phone never shows the twist. The HUD never mentions it.

## 13. Rule-set generator (non-classic codes)

`generateRules(code) → RuleSet`, one RNG per module (`CODE|rules|M`).

- **Wires**: for each n, build check1 and check2. Each check has 1 wire cond, plus a second cond (edgework or wire) with 50% probability. Choose its action uniformly among the valid actions. Otherwise uses `pos(k)`, `last`, or `lastNot(c)`. Reject a candidate if two of its three actions are identical positional actions. **Balance window**, measured on 4 000 simulated bombs with exactly n wires, drawn from a fixed RNG `rngFor(CODE|balance|n)`: P(check1) ∈ [0.12, 0.50], P(not check1 and check2) ∈ [0.12, 0.45], P(otherwise) ∈ [0.15, 0.55]. Try up to 500 candidates. A prototype of this generator measured a 13–19% pass rate per candidate, so a pass within 500 tries is effectively certain. If none pass anyway, use the classic rules for that n and log a console warning.
- **Keypad**: shuffle the numbers 1 to 12 over the glyphs; L = pick(ICE, VOX).
- **Pulse**: shuffle all 24 non-monochrome sequences, take 8, assign a shuffled frequency list. Pick k and add.
- **Gyro**: as described in section 11.4.
- **Tool lock**: L = pick; shuffle the 6 tools into the 6 grid cells.

Invariant tests (section 26): for 200 random codes, every generated rule set is valid, every simulated bomb has exactly one correct answer per module, and generation is deterministic.

## 14. App flow (state machine)

States: `setup → arming → scanning → ready → playing → (defused | exploded) → end`. Overlays: `lost` (during playing), `error`.

1. **setup**: game code field (pre-filled from localStorage), check word shown beside it, team A/B, round 1/2/3, "colour tags" toggle (colour-blind help, section 19.6), "sound" toggle, **Arm the bomb** button, "New game night", "Print manual" (opens `manual.html?code=…`), "Print plates, cards and score sheet" (opens `print.html?code=…`). An invalid code disables Arm.
2. **arming**: on the Arm tap, in this order and **inside the same user gesture**: create or resume the AudioContext; call `DeviceMotionEvent.requestPermission()` if it exists (iOS), without awaiting it before the next step; dynamically import the AR module; start MindAR (camera permission). Show "Starting camera…".
3. **scanning**: the camera feed with an outline hint "Point at bomb plate {T}. Hold the phone 25–45 cm above it." After 20 s without finding the plate, add tips: more light, flatten the paper, avoid glare, keep the other team's plate out of view.
4. **ready**: the team's plate has been found once. The bomb is visible with the clock showing 5:00, not running. Big **START** button and the text "Round {R} · {n} modules · Team {T}". Taps on modules do nothing.
5. **playing**: the timer runs. All interactions are live.
6. **defused / exploded**: effects (section 19.5), then **end** after 1.2 s or 1.5 s respectively.
7. **end**: result, score, strikes, wall-clock time, reason (for exploded: "Third strike", "Time ran out" or "Aborted"). Buttons: **Next round** (round + 1, attempt reset to 1; hidden after round 3), **Same round, new bomb** (attempt + 1, with confirmation), **Back to setup**.

Abort: a "hold to abort" button in the HUD (2 s long-press) explodes the bomb with reason "Aborted".

## 15. HUD

DOM overlay above the canvas. Top bar: `R{R} · Team {T}`, the timer `m:ss` (also shown on the 3D timer), and three strike pips. Bottom: a status line used for "Plate out of view", "Tool card: hold steady…" and similar messages, plus the mute button and hold-to-abort button. Use safe-area insets. Minimum touch target size is 44 px.

## 16. AR layer

### 16.1 Targets (compile order = target index)

| Index | Target | Image size compiled | Print size |
| --- | --- | --- | --- |
| 0 | Plate A | 1024 × 768 | 10 × 7.5 in |
| 1 | Plate B | 1024 × 768 | 10 × 7.5 in |
| 2 | Fuse card | 500 × 700 | 2.5 × 3.5 in |
| 3 | Magnet card | 500 × 700 | 2.5 × 3.5 in |
| 4 | Torch card | 500 × 700 | 2.5 × 3.5 in |
| 5 | Key card | 500 × 700 | 2.5 × 3.5 in |
| 6 | Scanner card | 500 × 700 | 2.5 × 3.5 in |
| 7 | Cutter card | 500 × 700 | 2.5 × 3.5 in |

Two different plates mean a phone only anchors its own team's plate, even if the rival plate is in view.

### 16.2 MindAR configuration

```ts
new MindARThree({
  container, imageTargetSrc: './targets/targets.mind', maxTrack: 2,
  uiLoading: 'no', uiScanning: 'no', uiError: 'no',
  filterMinCF: 0.001, filterBeta: 1000, warmupTolerance: 5, missTolerance: 5,
});
```

Add anchors for the team's plate (0 or 1) and all six cards (2 to 7). Ignore the other team's plate index (don't add an anchor for it). Cap the renderer pixel ratio at `min(devicePixelRatio, 2)`.

### 16.3 bombRoot and tracking loss

MindAR hides an anchor and sets an invisible matrix when the target is lost. So the bomb is **not** parented to the anchor. Instead `bombRoot` (a Group with `matrixAutoUpdate = false`) lives in the scene, and on every `onTargetUpdate` for the plate anchor, copy `anchor.group.matrix` into `bombRoot.matrix` while the anchor is visible.
When the plate is lost during **playing**: keep `bombRoot` at its last matrix, show the `lost` overlay (an animated CSS static texture at 35% opacity, plus "Plate out of view"), ignore taps, and pause gyro physics. The timer keeps running.
In **ready**, losing the plate just hides the bomb and shows the scanning hint again.

### 16.4 Tool card anchors

Each card anchor's group holds that tool's 3D model (hidden by default) for the presentation feedback. The presentation logic is in section 11.5.

## 17. Tilt and gravity (gyro module)

The bubble follows the tilt of the **phone**, not of the paper. The paper stays flat on the table. Gravity comes from the phone's motion sensor; the tracked plate is used only for how it is turned on screen, because the plate's tracked tilt is a few degrees off and changes as the phone moves.

1. Listen to `devicemotion`. `a = accelerationIncludingGravity`. Per the spec, at rest it points **away** from the Earth.
2. Gravity direction in camera space: `g_c = −s · rot(θ) · a / |a|`, where s = +1 by default and rot(θ) turns the x/y components by the screen orientation angle θ (`screen.orientation.angle`, else `window.orientation`; 0 in portrait). Ignore samples with |a| < 4 or > 16 m/s².
3. Plate rotation: R = the rotation part of the plate pose in the camera frame (`camera.matrixWorldInverse · bombRoot.matrix`; normalise each of the three basis columns). Plate axes in the camera frame: `x_c = R · (1, 0, 0)`, `y_c = R · (0, 1, 0)`, normal `n_c = R · (0, 0, 1)`.
4. **Level** is the phone pose when START is tapped: `g_0` = the first `g_c` after START. If the screen orientation angle changes, take `g_0` again (the bubble then drifts back toward the centre). If calibration (5) flips s after START, negate `g_0`.
5. **Sign calibration**: during the first 2.0 s after the plate is first found in a round (assumed flat on the table), average `dot(n_c, g_c)`. If the mean is above +0.5, set s = −1 (the browser reports inverted values). If it is below −0.5, keep s = +1. Otherwise keep s = +1 and log "calibration uncertain" in debug mode.
6. **Phone tilt** (`phoneTilt` in `src/game/gyro.ts`): `e1` = camera x made perpendicular to `g_0` and normalised, `e2 = e1 × g_0` (about screen up). Screen tilt `s2 = (g_c · e1, g_c · e2)`, whose length is the sine of the tilt angle since START and which points downhill. Turn it into dish axes by the best-fit turn of the plate on screen: `c = x_c.x + y_c.y`, `d = x_c.y − y_c.x`, normalised; `t = (c · s2.x + d · s2.y, −d · s2.x + c · s2.y)`. Low-pass it each frame: `tf += 0.25 · (t − tf)`. Deadzone: if |tf| < 0.03, use 0.
7. **Bubble physics** (dish coordinates aligned with plate x/y), a marble in a bowl: `acc = 25 · (2 · tf − p) − 8 · v`; `v += acc · dt`; `p += v · dt`, with dt clamped to 0.05 s. A steady tilt gives a steady position: 16° rests on a ring (0.55), and the rim (1.0) is at 30°, so only a tilt past about 30° rolls off.
8. **Fallback with no motion data** (permission denied, desktop, or no events within 1 s of START): use `g_c := −n_c` live, with `g_0` = `−n_c` captured at START. Show "Camera tilt mode" in small text under the dish. The game works the same way, with more jitter.
9. **Portrait and landscape**: gravity is turned into the screen frame by the screen orientation angle; on rotation the AR view refits (MindAR `resize()` on resize, orientationchange and video resize, repeated after 150/400/1000 ms); physics continues and level is taken again (4). Sign calibration is kept across rotations.

## 18. Tap rules (module focus)

Problem this solves: with the phone 35 cm above the plate, five wires are only a few millimetres apart on screen, which is too small to tap reliably. So taps work in two steps.

1. **Focus**: tapping anywhere on a module's plate focuses that module. A focused module gets a 2 px glowing outline (CSS-independent; an outline mesh in three.js), and the status line says "{Module name}: move closer if needed". Focusing never triggers an action. Tapping a different module moves focus. Tapping empty space clears focus.
2. **Act**: while a module is focused, a tap goes to the **nearest interactive element of that module in screen space**: project each element's anchor point to screen pixels and pick the nearest one within 48 CSS px of the finger. If none is within 48 px, the tap does nothing. This makes small elements usable without pixel-perfect aim.

A tap counts only when pointerdown and pointerup are less than 600 ms apart with less than 12 px of finger movement. This prevents accidental wire cuts while moving the phone. Taps are ignored outside **playing** and while the plate is lost. Focus clears when the plate is lost. Tool cards need no focus.

`window.__game.act` (section 26.2) bypasses focus and targets elements directly, but runs through the same action handlers.

## 19. Rendering

### 19.1 Dimensions (plate units)

- Casing: 0.84 (x) × 0.56 (y) × 0.14 (z), corner radius 0.02, centred on the origin, sitting on z = 0. (The plate is 1 × 0.75, so the casing leaves a visible border of printed art around it.)
- Top face slot grid: 3 columns centred at x = −0.27, 0, +0.27; 2 rows centred at y = +0.13 (back) and −0.13 (front). Slot plate size 0.25 × 0.23, raised 0.006 above the top face.
- Serial plate on the back face (+Y): 0.30 × 0.06, text readable from behind.
- Battery holders: up to 3 per side face (±X), cylinders with radius 0.018 and length 0.09, horizontal along y, centred at y = −0.15, 0, +0.15.
- Indicators on the front face (−Y): ICE at x = −0.18, VOX at x = +0.18. Lamp radius 0.018, with its label on a small plate below it.

### 19.2 Materials and light

Casing #3a3f44 (MeshStandard, metalness 0.6, roughness 0.5); module plates #5a6168; timer screen black with red digits; lit indicators emissive #ffc83d; lit LEDs green #3ddc84; strike LEDs red #ff3b30. Lighting: HemisphereLight(0xffffff, 0x444444, 1.0) plus DirectionalLight(0xffffff, 1.2) from (0.5, 1, 1). No shadows. Target 30 fps or better on a mid-range 2022 phone.

### 19.3 Text on the bomb

All text (serial, labels, timer digits, dial value) is drawn on CanvasTextures in a monospace bold font, at a minimum of 256 px texture height per text line.

### 19.4 Blank slots

A metal cover with 4 screw heads.

### 19.5 Effects

- Defused: all LEDs green, timer frozen, chime, green vignette, then the end screen after 1.2 s.
- Exploded: white flash for 120 ms, orange radial overlay, the casing scales up 1.3× and disappears, the container shakes for 600 ms (CSS transform), explosion sound, then the end screen after 1.5 s.

### 19.6 Colour tags (accessibility)

When enabled, wires get a tiny letter tag (R, B, Y, W, K), and the pulse lamp shows the colour's first letter on the hood's side. Off by default.

## 20. Audio

WebAudio only, synthesized, with no audio files.
- Tick: an 8 ms click every second (twice per second in the last 30 s).
- Strike: 220 Hz square wave for 250 ms.
- Solve: two sine notes, 660 then 990 Hz, 90 ms each.
- Defused: a C major arpeggio.
- Explosion: 1.2 s of white noise through a low-pass filter falling from 2 kHz to 100 Hz.

The mute setting persists in localStorage.

## 21. Persistence and resume

- localStorage (wrapped in try/catch): last code, team, round, colour tags, sound.
- sessionStorage key `round:{CODE}:{T}:{R}:{N}`: `{ startedAt, strikeTimes[], solved{}, moduleProgress{}, finished? }`, written on every state change.
- Reloading during **playing** resumes the round: the clock continues from `startedAt` and cut wires stay cut. If the time already ran out, it goes straight to an exploded end screen.
- Re-opening a finished round shows its end screen.

## 22. Error handling and edge cases

| Situation | Behaviour |
| --- | --- |
| Page not on HTTPS (and not localhost) | Error: "The camera needs a secure (https) link." |
| Camera permission denied | Error: "Camera is blocked. Allow it for this site in your browser settings, then reload." with a Reload button |
| No WebGL | Error: "This browser can't show 3D. Try Chrome or Safari." |
| `targets.mind` fails to load | Error: "Game files are missing. Reload, or rebuild targets." |
| Motion permission denied or unavailable | Gyro uses camera tilt mode (section 17.8). No error. |
| Phone rotated | Plays normally. The camera view refits; tracking may drop for a moment while the phone turns. |
| Tab hidden or phone locked | The timer keeps running (wall clock). On return, explode immediately if time is up. |
| Wake lock | Request `navigator.wakeLock.request('screen')` in **playing**. Ignore failure. Re-request on `visibilitychange`. |
| Rival plate in view | Ignored (no anchor). It may still occupy one of MindAR's 2 tracking slots, so the scanning tips say to keep it out of view. |
| Both plates of the same team (misprint) | Not handled; the print page labels plates clearly. |
| Card shown with no tool lock on the bomb | Ignored. |
| Same card held continuously after a wrong answer | Not evaluated again until it leaves view for 0.5 s. |
| Wrong team or round selected | The HUD shows team and round large so players notice. Not detectable by the app. |
| Two phones on different codes | Detectable by comparing check words; the setup screen shows the check word prominently. |
| Double tap on START | Idempotent. |
| Strike and solve in the same frame | Process events in the order they happened; the third strike ends the round before any later solve. |
| Last module solved at exactly 0:00 | Explodes. The timer check runs before input processing each frame. |

## 23. URL modes

| Param | Effect |
| --- | --- |
| `?sim=1` | No camera, no MindAR. Renders a virtual plate (textured with the plate art) on a grey table, with OrbitControls. The plate is always "tracked". Keys: L toggles plate lost; arrow keys tilt the virtual phone (20°/s while held, up to 45°; Up tips the top edge down, Right tips the right edge down; this drives gravity directly for the gyro, and orbiting the camera tilts it too); 1 to 6 holds tool cards Fuse to Cutter "in view" while the key is held. |
| `?test=1` | Exposes `window.__game` (section 26.2). Allowed in any mode. |
| `?debug=1` | Overlay with FPS, tracking states, calibration sign, tilt vector, and the **answer key** for every module. Never linked from the UI. |
| `?code=…&team=…&round=…` | Pre-fills setup (used by tests). |

## 24. Art and target pipeline (`scripts/gen-art.mjs`)

Generate original art as SVG with a seeded RNG (`rngFor('art|<name>')`), rasterise it with resvg, and write the results to `art/`, `public/targets/compile/` and `public/print/`.

- **Plates A and B** (4:3): background #f4efe6; 160 random shapes (circles, 3 to 6 sided polygons, thick lines) in the palette #111111, #e63946, #1d3557, #f1c40f, #2a9d8f, #ffffff, with 2 px black outlines; no line thinner than 3 px at compile size; no repeating patterns. A solid black bar 6% of the height along the **bottom** edge contains the white text "FRONT · TEAM A" (or B). A large letter "A" or "B" in a white circle sits in the top-left corner. Use different seeds per plate.
- **Tool cards** (5:7): the same shape style in the border area. The centre has a white rounded rectangle with a large pictogram of the tool (drawn from simple SVG shapes) and the tool name in bold capitals.
- Compile PNGs are used by `npm run targets`. Print PNGs are at 300 dpi (plates 3000 × 2250, cards 750 × 1050).
- Players can replace the art with their own images of the same aspect ratio, then rerun `npm run targets`.

## 25. Print pages

All print pages use CSS `@page { size: letter; margin: 0.5in }`. Each page is one `<section class="page">` with `break-after: page`. Print instructions appear on screen only (`@media screen`): "Print at 100% scale, margins Default, background graphics ON".

### 25.1 `print.html?code=CODE` (landscape: `@page { size: letter landscape }`)

1. Plate A: a 10 × 7.5 in image, centred.
2. Plate B: the same.
3. Tool cards: 6 cards at 2.5 × 3.5 in in a 3 × 2 grid with dashed cut lines. Print this page twice, one copy per team.
4. Score sheet: the game code and check word in large type, then a table with rows Round 1, Round 2, Round 3, Total and columns Team A (seconds left, strikes, +30 first?) and Team B (same).

Note on screen: "Plates only need the right shape, not an exact size. If your printer scales them, the bomb just gets bigger or smaller."

### 25.2 `manual.html?code=CODE` (portrait)

Six pages, printed twice (one copy per team). Every page has a header `{ROLE} · Page {i} of 6` and a footer `Game code {CODE} · Check word {WORD} · Experts only. Never show this page to the Defuser.`

1. **Reader, page 1: Twists and Wires.** A twist box: "Round 1: no twist. Round 2: {text}. Round 3: {text}." Then the wires decision map as generated SVG, in the same layout as the design doc's diagram (three columns for 3, 4 and 5 wires; two yes/no checks and an otherwise each), with the rule sentences from section 11.1.
2. **Reader, page 2: Glyph keypad.** A 4 × 3 grid of the 12 glyphs, each with its nickname and number. The rule sentence goes below.
3. **Reader, page 3: Pulse light.** How the blinking works (three colours, then a long pause). The 8-row table sorted by first colour, then second. The battery modifier sentence. How to use the dial (arrows, SEND).
4. **Toolkeeper, page 4: Twists and Edgework.** The same twist box. Where to find the serial (back side; vowels are A, E and U; the last character is always a digit; 0 is even), batteries (on both sides; count both), and the indicator lights (front side; ICE on the left, VOX on the right; lit = glowing yellow).
5. **Toolkeeper, page 5: Gyro level.** How START works, what "in the ring" means, the 3-row table, and "Rolling off the dish is a strike."
6. **Toolkeeper, page 6: Tool lock.** The three padlock icons drawn large, then the icon × lit/unlit grid naming the tools, as in the design doc's tool-lock diagram.

`CLASSIC-00` must render rules identical to the design doc's.

## 26. Testing

### 26.1 Unit tests (vitest, `tests/unit/`)

- rng: `hash32('FROST-27|check')` is stable (snapshot); mulberry32 sequences are stable (snapshot of the first 5 values for seed 1).
- Code parsing: valid, invalid, normalisation cases.
- Bomb generation: snapshot `generateBomb('CLASSIC-00', T, R, 1)` for all 6 team/round combinations. Determinism: same inputs give deep-equal output. Different attempts give different bombs.
- Invariants over 200 random codes × 6 bombs: never monochrome wires; batteries 0 to 4 with at most 3 per side; serial format; pulse in slot 2 or 5; slot 4 is the timer; exactly one correct answer per module.
- Balance window (section 13) for 50 random codes.
- Timer math: strikes at known times give the expected remaining time; the third strike explodes.
- Gyro physics step: given a constant tilt, the bubble settles at 2 · tilt within tolerance; a steady 24° tilt never rolls off; off-dish detection works past 30°. Phone tilt: the downhill direction maps into dish axes for a plate turned on screen and a phone held at 45°, and does not change with errors in the plate's tracked tilt.
- Tap targeting (section 18) as a pure function: given projected element positions and a tap point, it returns the nearest element within 48 px, or none.
- Twists applied to the vectors below.

**CLASSIC-00 test vectors** (edgework not mentioned is irrelevant):

| # | Module | Bomb | Twist | Expected |
| --- | --- | --- | --- | --- |
| 1 | Wires | yellow, red, blue · serial ends 4 | none | wire 1 |
| 2 | Wires | red, blue, red · serial ends 7 | none | wire 2 |
| 3 | Wires | blue, white, black · serial ends 2 | none | wire 1 |
| 4 | Wires | black, red, black, blue | none | wire 3 |
| 5 | Wires | red, blue, yellow, red · 2 batteries | none | wire 3 |
| 6 | Wires | red, white, blue, red · 3 batteries | none | wire 3 |
| 7 | Wires | red, red, yellow, white, blue · serial KA3B9 + last digit | none | wire 4 |
| 8 | Wires | yellow, yellow, blue, red, black · serial BCDFG2 | none | wire 1 |
| 9 | Wires | blue, blue, red, white, black · serial BCDFG2 | none | wire 2 |
| 10 | Wires | black, red, black, blue | COUNT_FROM_RIGHT | wire 1 |
| 11 | Keypad | Moon, Fork, Kite, Waves · VOX unlit | none | Waves, Fork, Kite, Moon |
| 12 | Keypad | Moon, Fork, Kite, Waves · VOX lit | none | Moon, Kite, Fork, Waves |
| 13 | Keypad | Moon, Fork, Kite, Waves · VOX lit | REVERSE_KEYPAD | Waves, Fork, Kite, Moon |
| 14 | Keypad | Moon, Fork, Kite, Waves · ICE lit, VOX unlit | SWAP_LIGHTS | Moon, Kite, Fork, Waves |
| 15 | Pulse | blue, white, red · 2 batteries | none | 340 |
| 16 | Pulse | blue, white, red · 3 batteries | none | 355 |
| 17 | Pulse | blue, white, red · 3 batteries | BATTERY_DRAIN | 340 |
| 18 | Gyro | 1 battery | none | blue 5 s |
| 19 | Gyro | 3 batteries | none | yellow 8 s |
| 20 | Gyro | 4 batteries | none | red 5 s, then blue 5 s |
| 21 | Gyro | 4 batteries | BATTERY_DRAIN | yellow 8 s |
| 22 | Tool lock | bolt · ICE lit | none | Fuse |
| 23 | Tool lock | drop · ICE unlit | none | Key |
| 24 | Tool lock | eye · ICE lit, VOX unlit | SWAP_LIGHTS | Cutter |

(Vector 7: the serial is "KA3B9" plus any final digit, e.g. KA3B97. Vector 10: reversed list is blue, black, red, black; the second black is reversed position 4, which is displayed position 1.)

### 26.2 Test hooks (`?test=1`)

```ts
window.__game = {
  state(): GameStateSnapshot,              // phase, remainingMs, strikes, modules with solved flags
  answers(): Record<ModuleId, unknown>,    // the answer key
  start(): void,                           // same as tapping START
  act(moduleId, action): void,             // cutWire(pos) | pressKey(glyph) | dialSet(value) | send() |
                                           // gyroStart() | gyroHold(ring) | presentTool(tool)
  setTime(msElapsed): void,                // test-only clock override
};
```
`act` goes through the same code path as real input, after the tap layer.

### 26.3 E2E (Playwright, `tests/e2e/`)

1. **Sim defuse**: `/?sim=1&test=1&code=CLASSIC-00&team=A&round=1` → Arm → START → act on every module with `answers()` → state is `defused` and the score equals the remaining seconds.
2. **Sim explode**: three wrong actions → `exploded`, reason "Third strike".
3. **Sim timeout**: `setTime(300000)` → `exploded`, reason "Time ran out".
4. **Tracking**: launch Chrome with `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream --use-file-for-fake-video-capture=<fixture>.y4m` and the permission `camera`. `/?test=1&code=CLASSIC-00&team=A` → Arm → state reaches `ready` within 30 s.
5. **Tool card**: the card fixture video → the card is detected (debug state shows the card tracked).
6. **Print**: `manual.html?code=CLASSIC-00` → `page.pdf()` has 6 pages; `print.html` has 4 pages.

Fake camera fixture command (`make-fake-camera.mjs`, using ffmpeg-static; verified working):

```
ffmpeg -y -loop 1 -i public/targets/compile/plate-a.png -t 4 -r 15
  -vf "scale=520:-1,pad=640:480:(ow-iw)/2:(oh-ih)/2:color=0x404850,
       perspective=x0=30:y0=20:x1=610:y1=40:x2=0:y2=470:x3=640:y3=450:sense=destination,format=yuv420p"
  tests/fixtures/fake-plate-a.y4m
```

The `.y4m` files are large (about 28 MB). Add them to `.gitignore` and generate them in a `pretest:e2e` script.

## 27. Milestones (build in order; each ends green)

| # | Milestone | Done when |
| --- | --- | --- |
| M0 | Scaffold: Vite + TS strict, vendored MindAR, scripts, vitest, Playwright, `DECISIONS.md`, README | `npm run build`, `npm test` and `npm run vendor:mindar` succeed |
| M1 | Game core: rng, code, edgework, layout, all five modules' data and answers, classic rules, twists, timer, score | All unit tests in section 26.1, including all 24 vectors, pass |
| M2 | Rule generator + balance + invariants | 200-code invariant and balance tests pass; deterministic |
| M3 | Art + targets + fake camera | `public/targets/targets.mind` holds 8 targets; tracking E2E (26.3 #4) passes |
| M4 | Sim-mode game: render, all module interactions, HUD, timer, strikes, effects, end screens, persistence | E2E 26.3 #1 to #3 pass; manual look in a desktop browser |
| M5 | AR mode: MindAR wrapper, bombRoot, loss handling, tool cards, gravity, calibration, permissions, overlays, wake lock | E2E #4 and #5 pass; then the human phone checklist (section 28) |
| M6 | Print pages | E2E #6 passes; the classic manual matches the design doc's rules |
| M7 | Audio, polish, GitHub Pages deploy | The site is live and works on a phone over HTTPS |
| M8 | Optional: Blender casing | Section 30 |

After each milestone: run all tests, update README, and add a line to `DECISIONS.md` if anything was decided.

## 28. Phone test checklist (human, after M5)

1. iPhone (Safari) and Android (Chrome) both open the HTTPS dev URL and reach **ready** on a printed plate.
2. The bomb sits flat on the plate and stays put while you walk around it.
3. The serial is readable only from behind; batteries are visible on both sides; ICE and VOX are on the front.
4. The pulse lamp is visible only from the right side.
5. With the paper flat, tilting the phone rolls the bubble toward the low side and it rests there; holding the phone still keeps it still. iPhone shows the motion permission prompt once.
6. Focus the wires module and tap each wire in turn from 30 cm away: the intended wire is chosen every time (section 18).
7. Every tool card is detected within about 2 s when held 20–30 cm from the phone.
8. Covering the plate with a hand shows "Plate out of view", the timer keeps running, and taps are ignored.
9. A full round on each phone ends correctly (defuse and explode).
10. Two teams playing side by side: neither phone picks up the other team's plate.

## 29. Deploy

`vite.config.ts`: `base: './'`, `build.rollupOptions.input = { main: 'index.html', manual: 'manual.html', print: 'print.html' }`. GitHub Actions `pages.yml`: on push to `main`, run `npm ci`, `npm test` and `npm run build`, then upload `dist/` with `actions/upload-pages-artifact` and deploy with `actions/deploy-pages`. Do not commit the `.y4m` fixtures. `targets.mind` is committed, so CI never needs Chrome to build.

## 30. Optional: Blender casing (M8)

`blender/build_bomb.py` is a Blender Python script, run with `blender -b -P blender/build_bomb.py`. It builds the casing with bevelled edges at real size in metres (0.2134 × 0.1422 × 0.0356, which is 0.84 × 0.56 × 0.14 plate units), named objects `Casing`, `SlotAnchor_0` to `SlotAnchor_5` (empties at slot centres), `SerialAnchor`, `BatteryAnchor_L_0..2`, `BatteryAnchor_R_0..2`, `IndicatorAnchor_ICE` and `IndicatorAnchor_VOX`. It saves `blender/bomb.blend` and exports `public/models/bomb.glb`.
When `models/bomb.glb` exists, the renderer loads it with GLTFLoader, scales it by 1 / 0.254 (metres to plate units), uses `Casing` in place of the procedural casing, and attaches modules and edgework to the anchors by name. Otherwise it falls back to procedural geometry. The player can open `bomb.blend` in Blender to see how the bomb is built and restyle it.

---

## 31. Languages

- Three languages: English (`en`), Simplified Chinese (`zh-Hans`), Traditional Chinese (`zh-Hant`, Taiwan wording).
- Choice order: `?lang=` in the URL, then localStorage `arbomb:lang`, then the browser language (zh-TW/HK/MO/Hant → zh-Hant, other zh → zh-Hans), else English.
- The setup screen has a three-button picker; its print links carry `&lang=`. `manual.html` and `print.html` read `lang` and show a switcher in their screen-only note.
- Shared vocabulary (roles, modules, colours, glyphs, tools, lock icons, bomb button words) lives in `src/i18n/glossary.ts`; the app (`src/i18n/app.ts`) and the manual (`src/i18n/rules.ts`, `src/print/strings.ts`) both use it, so screen and paper match.
- `src/game/` stays English and pure. Chinese rule text is generated from the same rule data and must mean exactly the same as the English.
- Plates and tool cards keep their English art (they are camera targets). Chinese names tools as 保险丝（FUSE）. Codes, check words, serial numbers and ICE/VOX stay in Latin letters.
- Manual on a phone (screen narrower than 700 px): one column, body text ≥ 18 px (CJK 19 px), sticky contents bar. Print layout is unchanged in page count (6 + 4 pages in every language).

## Appendix A. Word lists

`CODE_WORDS` (30, for New game night; all 3 to 8 letters): FROST, SLEET, EMBER, PINE, CEDAR, MAPLE, BIRCH, AURORA, CANDLE, COCOA, SPRUCE, HOLLY, NORTH, POLAR, GLACIER, BLIZZARD, IGLOO, MITTEN, SCARF, SLED, SNOWY, TUNDRA, WINTER, CRYSTAL, COMET, ORBIT, LANTERN, BEACON, HARBOR, SUMMIT.

`CHECK_WORDS` (32): OTTER, RAVEN, BISON, HERON, MOOSE, LYNX, WALRUS, BEAVER, FALCON, BADGER, ORCA, PUFFIN, COYOTE, MARTEN, CARIBOU, PLOVER, TURTLE, SALMON, WREN, ROBIN, SPARROW, HAWK, EAGLE, OWL, FOX, HARE, ELK, MINK, SEAL, CRANE, GOOSE, LOON.

## Appendix B. Glyph paths (100 × 100 grid, stroke only, width 8, round caps and joins)

| Glyph | Path |
| --- | --- |
| Waves | `M12 40 Q24 24 36 40 T60 40 T84 40 M12 66 Q24 50 36 66 T60 66 T84 66` |
| Comb | `M15 30 H85 M22 30 V75 M36 30 V75 M50 30 V75 M64 30 V75 M78 30 V75` |
| Fork | `M30 15 V45 M50 15 V45 M70 15 V45 M30 45 Q30 60 50 60 Q70 60 70 45 M50 60 V88` |
| Crown | `M15 78 L22 28 L40 55 L50 20 L60 55 L78 28 L85 78 Z` |
| Spiral | `M50 50 A5 5 0 0 1 60 50 A10 10 0 0 1 40 50 A15 15 0 0 1 70 50 A20 20 0 0 1 30 50 A25 25 0 0 1 80 50` |
| Anchor | `M50 22 V85 M35 32 H65 M18 60 Q22 85 50 85 Q78 85 82 60 M43 15 A7 7 0 1 0 57 15 A7 7 0 1 0 43 15` |
| Ladder | `M32 12 V88 M68 12 V88 M32 28 H68 M32 50 H68 M32 72 H68` |
| Kite | `M50 10 L80 42 L50 90 L20 42 Z M20 42 H80 M50 10 V90` |
| Bowtie | `M15 25 L50 50 L15 75 Z M85 25 L50 50 L85 75 Z` |
| Star | `M50 10 L61 38 L90 38 L66 56 L75 86 L50 68 L25 86 L34 56 L10 38 L39 38 Z` |
| Eye | `M12 50 Q50 15 88 50 Q50 85 12 50 Z M40 50 A10 10 0 1 0 60 50 A10 10 0 1 0 40 50` |
| Moon | `M62 15 A35 35 0 1 0 62 85 A40 40 0 0 1 62 15 Z` |

These paths were rendered and checked on 2026-12-17: all 12 read as distinct shapes. Render them once in M1 as `art/glyphs.png` to confirm nothing changed.

## Appendix C. Colours used in game logic

| Name | Wire / lamp colour |
| --- | --- |
| red | #e53935 |
| blue | #1e63d6 |
| yellow | #ffd400 |
| white | #f5f5f5 |
| black | #1a1a1a |

The pulse lamp uses red #ff3030, blue #3070ff and white #ffffff at emissive intensity 2.
