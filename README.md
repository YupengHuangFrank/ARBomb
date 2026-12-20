# AR Bomb Defusal

A party game for six people, two phones and some printed paper. Point a phone at a printed
"bomb plate" and a 3D bomb appears on the table. One person can see the bomb, the others have
the manual. Talk fast.

- [For players](#for-players)
- [For developers](#for-developers)

---

# For players

## What is it?

Two teams of three race to defuse their own bomb.

- The **Defuser** holds the phone and sees the bomb. They never look at the manual.
- The **Reader** and the **Toolkeeper** hold the printed manual. They never look at the phone screen.
  The Reader has pages 1 to 3, the Toolkeeper pages 4 to 6.
- Everyone can talk as much as they like. The Defuser describes what they see, the experts
  find the matching rules and say what to do.

A game night is **3 rounds of 5 minutes**. Each round adds more modules to the bomb.

**Languages:** English, 简体中文 and 繁體中文. Pick one at the top of the setup screen. The phone
remembers it, and the manual and print links open in the same language. Everyone should use the same
language, so the words on the phone match the words in the manual.

**Manual on a phone:** the Experts don't have to print the manual. Open **Print manual** on their
phones instead: on a phone it shows large text in one column, with a bar at the top to jump between
modules.

## What you need

- Two phones (one per team) with a camera: iPhone with Safari or Android with Chrome.
- A printer with **Letter** paper.
- The link to the game site: https://yupenghuangfrank.github.io/ARBomb/
- A table with good light.

## Print the materials

Open the game site on a computer. Below the **Arm the bomb** button there are two links:

1. **Print manual**: 6 pages. Print it **twice**, one copy per team.
2. **Print plates, cards and score sheet**: 4 pages (Plate A, Plate B, tool cards, score sheet).
   Print the **tool card page twice**, one copy per team. Cut the cards out along the dashed lines.

In the print dialog choose:

- Scale **100%** (not "Fit to page")
- Margins **Default**
- **Background graphics ON**

Plate A goes to Team A, Plate B to Team B. Lay each plate flat on the table, with the black
**FRONT** bar facing the Defuser.

## Game code and check word

Everything (the bombs and the rules in the manual) comes from the **game code**. The default code
is `CLASSIC-00`, which always has the same rules, so you can print once and play many times.

**New game night** (on the setup screen) makes a fresh code with brand new rules. When you use it:

1. Print a **new manual** for that code (the old one will be wrong).
2. Type the same code on both phones.
3. Check that both phones show the same **check word** beside the code. The same word is printed
   at the bottom of every manual page and on the score sheet. If any of them differ, someone has
   the wrong code.

## Play a round

1. Open the site on the Defuser's phone. Hold it upright or sideways: sideways (landscape) shows a bigger bomb.
2. Pick your **team** (A or B) and the **round** (1, 2 or 3), then tap **Arm the bomb**.
3. Allow the **camera**. On iPhone also allow **motion and orientation** (needed for one module).
4. Point the phone at your team's plate from about **25 to 45 cm** (10 to 18 in) above it.
   The bomb appears with the clock at 5:00.
5. When everyone is ready, tap **START**. The clock runs.

While playing:

- **Tap a module to select it**, then tap its parts (wires, buttons, dial). Move closer if parts
  look small. Tapping empty space clears the selection.
- Walk around the plate: some things on the bomb can only be seen from certain sides.
- A mistake is a **strike**. Each strike makes the clock run faster. **Three strikes and it explodes.**
  So does reaching 0:00.
- **Tool lock**: the Defuser holds the right printed **tool card** in front of the camera and keeps
  it still for about a second. The bomb does not need to be in view at that moment.
- **Gyro level**: tap the module's small **START** button first, then tilt the **phone** (leave the
  paper flat). The bubble rolls downhill like a marble in a bowl. However you hold the phone when you
  tap START counts as level. About 15° of tilt reaches a ring; past about 30° it rolls off.
- Need to give up? Press and hold **Hold to abort** for 2 seconds. That counts as an explosion.

When the bomb is defused or explodes, the end screen shows the result. Write it on the score sheet,
then tap **Next round** (or **Same round, new bomb** to replay, or **Back to setup**).

## Scoring

- **Defused**: your score is the number of whole seconds left on the clock.
- **Exploded** (three strikes, time ran out, or aborted): 0.
- **First team to defuse** in a round: **+30**. The end screen shows the exact time of the defuse
  (for example `Defused at 21:43:07`) to settle arguments.
- After 3 rounds the highest total wins. If it is a tie, the team with **fewer total strikes**
  wins. Still tied? You share the win.

## Troubleshooting

| Problem | Try this |
| --- | --- |
| "The camera needs a secure (https) link" | Make sure the address starts with `https://`. |
| "Camera is blocked" | Allow the camera for this site, then reload. Android Chrome: tap the icon left of the address, then Permissions, Camera, Allow. iPhone Safari: tap **aA** in the address bar, then Website Settings, Camera, Allow. |
| The plate is never found | More light; flatten the paper; avoid shiny reflections; hold the phone 25 to 45 cm away; keep the other team's plate out of view. |
| "Camera tilt mode" under the gyro dish | Motion access was not allowed, so the game reads the tilt from the camera instead. It still works, a little shakier. To use the motion sensor on iPhone, close the tab, open the link again, and tap **Allow** when asked. |
| "Plate out of view" | Point the phone back at your plate. The clock keeps running and taps are ignored until the plate is back. |
| The phone locked or I switched apps | The clock keeps running. Open the page again; the round continues where it was. |
| Both phones disagree | Compare the check words. Fix the code on the phone that is different. |

---

# For developers

Static site built with Vite 5 and TypeScript, three.js `0.160.1` and a vendored copy of MindAR
`1.2.5` for image tracking. No server: the game code seeds everything. `SPEC.md` is the full
build spec; `DECISIONS.md` logs choices the spec did not make.

## Setup (Windows PowerShell)

Needs Node.js 20 or 22, and Google Chrome for `npm run targets` and the end-to-end tests
(without Chrome, run `npx playwright install chromium` once).

```powershell
npm install
npm test
npm run build
```

`vendor/mind-ar/` is committed. Run `npm run vendor:mindar` only if that folder is missing.
**Never** run `npm install mind-ar`: it pulls the native `canvas` module, which breaks on Windows.
Keep `three` at exactly `0.160.1` (MindAR imports `sRGBEncoding`, removed in r162).

## npm scripts

| Script | Does |
| --- | --- |
| `npm run dev` | HTTPS dev server on the LAN (port 5173, self-signed certificate) |
| `npm run build` | Type-check, then build `index.html`, `manual.html` and `print.html` into `dist/` |
| `npm run preview` | Serve the built `dist/` (port 4173) |
| `npm test` | Unit tests (vitest), including the `CLASSIC-00` rules and the 24 test vectors |
| `npm run test:e2e` | Playwright: sim mode, fake-camera tracking and print pages (builds the fake-camera videos first if missing) |
| `npm run vendor:mindar` | Download MindAR 1.2.5 into `vendor/mind-ar/` and verify its SHA-256 |
| `npm run art` | Regenerate plate and tool card art into `art/`, `public/targets/compile/` and `public/print/` |
| `npm run targets` | Compile the art into `public/targets/targets.mind` (headless Chrome, a few minutes) |
| `npm run fakecam` | Build `tests/fixtures/*.y4m` fake-camera videos (not committed) |

## Testing without a phone

Add these to the URL of `npm run dev` (for example `https://localhost:5173/?sim=1`):

- `?sim=1`: whole game in a desktop browser with a virtual plate. Keys: **L** toggles plate lost,
  **arrow keys** tilt the virtual phone (for the gyro), **1 to 6** hold tool cards Fuse, Magnet, Torch, Key, Scanner, Cutter.
- `?test=1`: exposes `window.__game` for Playwright.
- `?debug=1`: overlay with FPS, tracking state, tilt and the answer key. Never linked from the UI.
- `?code=FROST-27&team=B&round=2`: pre-fills the setup screen.

## Testing on a phone over the LAN

1. Run `npm run dev` on the PC.
2. Find the PC's LAN address:

   ```powershell
   Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' } | Select-Object InterfaceAlias, IPAddress
   ```

   (or run `ipconfig` and look for "IPv4 Address").
3. On a phone on the same Wi-Fi, open `https://<PC-LAN-IP>:5173` and accept the certificate warning
   once. If the page does not load, allow Node.js through Windows Firewall on private networks.

## Replacing the art

Replace the PNGs in `public/targets/compile/` and `public/print/` with your own images of the same
aspect ratio (plates 4:3, cards 5:7), or edit `scripts/gen-art.mjs` and run `npm run art`. Then
always run:

```powershell
npm run targets
```

and commit `public/targets/targets.mind` together with the new art.

## Blender casing (optional)

`blender/build_bomb.py` builds the bomb casing and its named anchors, saves `blender/bomb.blend`
and exports `public/models/bomb.glb`. Run it from the repo root:

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b -P blender/build_bomb.py
```

The game loads `public/models/bomb.glb` if it exists and falls back to a procedural casing if it is
missing or lacks an anchor. Open `bomb.blend` to restyle the casing (keep the anchor empties where
they are).

## Project layout

| Path | Contents |
| --- | --- |
| `index.html`, `manual.html`, `print.html` | Game app, printable manual, printable plates/cards/score sheet |
| `src/game/` | Pure game logic: seeded RNG, codes, bombs, modules, rules, twists, timer (no DOM) |
| `src/app/` | State machine, setup screen, HUD, input, settings, persistence |
| `src/ar/` | MindAR wrapper, sim tracker, gravity and tilt |
| `src/render/` | three.js bomb, modules, tool models, effects, Blender casing loader |
| `src/audio/` | WebAudio synth |
| `src/print/` | Manual pages, plates, cards, score sheet |
| `src/test-hooks.ts` | `window.__game` (only with `?test=1`) |
| `scripts/` | Vendoring, art, target compilation, fake camera |
| `tools/compile-targets.html` | Dev-only page used by `npm run targets` |
| `art/`, `public/` | Generated art, compiled targets, `models/bomb.glb` |
| `vendor/mind-ar/` | Vendored MindAR files and licence |
| `tests/unit/`, `tests/e2e/` | Vitest and Playwright tests |
| `blender/` | Optional Blender casing script and `.blend` |
| `.github/workflows/pages.yml` | GitHub Pages deploy |

## Deploy to GitHub Pages

The workflow `.github/workflows/pages.yml` runs on every push to `main` (or by hand from the
Actions tab): `npm ci`, `npm test`, `npm run build`, then publishes `dist/`. It needs no Chrome
because the art and `targets.mind` are committed.

1. Create an empty repository on GitHub (no README). On a free account it must be **public** for
   Pages.
2. Log in the GitHub CLI once:

   ```powershell
   gh auth login
   ```

3. Connect the repo and push:

   ```powershell
   git remote add origin https://github.com/<user>/<repo>.git
   git push -u origin main
   ```

4. On GitHub open the repo's **Settings**, then **Pages**, and set **Source** to **GitHub Actions**.
   Rerun the workflow from the **Actions** tab if the first run happened before this.
5. The site is at `https://<user>.github.io/<repo>/`. It is HTTPS, so phones can use the camera
   with no certificate warning.

## Phone test checklist (after deploying)

1. iPhone (Safari) and Android (Chrome) both open the site and reach the START screen on a printed plate.
2. The bomb sits flat on the plate and stays put while you walk around it.
3. The serial is readable only from behind; batteries are visible on both sides; ICE and VOX are on the front.
4. The pulse lamp is visible only from the right side.
5. With the paper flat, tilting the phone rolls the bubble toward the low side and it rests there. iPhone shows the motion prompt once.
6. Select the wires module and tap each wire in turn from 30 cm away: the intended wire is chosen every time.
7. Every tool card is detected within about 2 s when held 20 to 30 cm from the phone.
8. Covering the plate with a hand shows "Plate out of view", the timer keeps running, and taps are ignored.
9. A full round on each phone ends correctly (defuse and explode).
10. Two teams side by side: neither phone picks up the other team's plate.
