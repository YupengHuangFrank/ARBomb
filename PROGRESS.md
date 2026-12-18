# Progress (shared by everyone working on this repo)

Each workstream owns its section. Update only your own section: status, what is done, what is left, and any decision not covered by `SPEC.md` (the lead copies those into `DECISIONS.md`). Keep entries short. Do not run `git commit`; the lead commits.

Status values: `todo` · `in progress` · `blocked: <why>` · `done (verified: <how>)`

## Lead: app core (sim + AR wiring, HUD, input, audio, tests) — status: done (verified: npm test, npm run test:e2e, npm run build)

- [x] M0 scaffold, vendored MindAR (SHA-256 verified)
- [x] M1–M2 game core, classic rules, 24 vectors, rule generator, balance/invariant tests (75 unit tests green)
- [x] M3 art (`npm run art`), targets compiled headless (`public/targets/targets.mind`, 8 targets), fake-camera fixtures
- [x] Renderer (`src/render/`): bomb, modules, tools; Blender casing wired via `override`
- [x] App state machine, HUD, tap input, sim tracker, MindAR tracker, gravity, audio, persistence, test hooks
- [x] E2E: sim #1–#3 + taps + resume, tracking #4 + #5, print #6 — 12/12 green; `npm run build` ok (commit 95a769e)
- [x] Merged deploy/README and review fixes; added AR tap + camera-feed checks to track-plate e2e; 75 unit + 12 e2e green, build ok
- [ ] Owner: create GitHub repo, `gh auth login`, push, Pages source = GitHub Actions; run SPEC 28 phone checklist

## Print pages (M6) — owner: print subagent — status: done (verified: tsc clean, vitest 75/75, playwright --project=print 3/3 (manual 6 PDF pages, print 4 PDF pages, no page overflow, CLASSIC wire sentences present), screenshots checked by eye, 100 generated codes measured: page 1 keeps >= 124 px spare)

- [x] manual.html (6 portrait pages) and print.html (4 landscape pages): src/print/{common,manual,wiresMap,sheets}.ts, manual-entry.ts, print-entry.ts, base.css, manual.css, sheets.css
- [x] tests/e2e/print.spec.ts (page counts via /Type /Page in page.pdf({ preferCSSPageSize: true }), overflow check per .page, CLASSIC-00 wire sentences, FROST-27 + invalid-code fallback)
- Decisions:
  - 2026-12-17 · 25.2 · Glyph grid keeps the fixed GLYPHS order (not sorted by number) · same shape sits in the same place in every manual
  - 2026-12-17 · 25.2 · Wires map shows each check as 'CHECK n: IS THIS TRUE?' with conditions, YES arrow to the action, NO arrow down; full rule sentences printed under the map as text · keeps the map compact and the sentences searchable/testable
  - 2026-12-17 · 25.2 · Page 4 adds a top-down bomb sketch (serial back, batteries left/right, ICE/VOX front, FRONT = black bar on the plate) · visual aid for the edgework text already in SPEC 10.1/25.2
  - 2026-12-17 · 25.1 · Score sheet lists the SPEC 9.4 scoring rules under the table · players record scores by hand
  - 2026-12-17 · 25 · Missing/invalid ?code falls back to CLASSIC-00 with a red screen-only note · per task brief
  - 2026-12-17 · 26.3 · print e2e uses page.pdf({ preferCSSPageSize: true, printBackground: true }) · without it Playwright ignores @page landscape

## Blender casing (M8) — owner: blender subagent — status: done (verified: Blender 5.3.1 headless build writes both files; real `loadCasing` run in Node puts all 15 anchors at spec bomb-space positions, `SlotAnchor_0` = (−0.27, 0.13, 0.14), casing bbox x ±0.425 (with bolts) / y ±0.285 / z 0..0.14; missing file → null; Eevee preview render checked by eye; `tsc --noEmit` shows no errors in glbCasing.ts)

- [x] `blender/build_bomb.py` → `blender/bomb.blend` (97 kB) + `public/models/bomb.glb` (34 kB). Optional `-- --render <png>` for a preview.
- [x] `src/render/glbCasing.ts`: `loadCasing(url?)` → `{ casing, anchors }` or null; also exports `ANCHOR_NAMES`, `gltfToBomb()` (pure), `METRES_PER_PLATE_UNIT`
- [x] Verify anchors numerically, preview render, tsc
- Left for lead: wire `loadCasing()` into BombView (`override`) and place modules/edgework at `anchors.get(name)!.position`.
- 2026-12-17 · 30 · .glb is exported standard Y-up; `loadCasing` rotates +90° about X and scales 1/0.254 · keeps the file correct in any glTF viewer while giving Z-up bomb space in game.
- 2026-12-17 · 30 · Anchors are returned unparented, identity rotation, position in bomb space (not children of the scaled model) · attaching modules to them never inherits the 1/0.254 scale or axis rotation.
- 2026-12-17 · 30 · Serial, battery and indicator anchors sit on their face at mid-height z = 0.07 · SPEC gives x/y only for these; face centre height is the neutral attach point.
- 2026-12-17 · 30 · `loadCasing` returns null if `Casing` or any of the 15 anchors is missing · a restyled model that lost an anchor falls back to the procedural casing instead of breaking.
- 2026-12-17 · 30 · Casing detail: two overlapping bevelled shells give a lid seam at z ≈ 0.03, plus 8 hex bolts (2nd material `BoltSteel` #9aa3ab) on the side faces outside edgework zones; top face flat · rugged look without touching slot or edgework areas.

## Deploy + README (M7) — owner: deploy subagent — status: done (verified: pages.yml parsed by a small structural YAML parser (no tabs, even indents, expected keys/steps); action major tags confirmed live via GitHub API; package-lock has linux-x64 rollup/esbuild/resvg binaries for `npm ci` on ubuntu; every path, script and URL mode in README checked against the repo; `Get-NetIPAddress` line run in PowerShell 5.1. NOT verified: an actual CI run or the live site, because there is no GitHub remote yet)

- [x] `.github/workflows/pages.yml`: push to `main` + `workflow_dispatch`; Node 22 with npm cache; `npm ci`, `npm test`, `npm run build`; upload `dist/`; deploy job in `github-pages` environment; permissions contents read / pages write / id-token write; concurrency group `pages`
- [x] `README.md`: players part (roles, what you need, printing, game code + check word, playing a round, scoring, troubleshooting) and developers part (setup, scripts, URL modes, LAN phone testing, art → targets, Blender casing, layout, GitHub Pages deploy, phone checklist). All commands PowerShell.
- Left for the owner: create the GitHub repo, `gh auth login`, add remote, push, set Pages Source to "GitHub Actions", then run the phone checklist on the live URL.
- 2026-12-17 · 29 · Workflow uses actions/checkout@v7, setup-node@v7, configure-pages@v6, upload-pages-artifact@v5, deploy-pages@v5 · latest major tags on GitHub as of today.
- 2026-12-17 · 29 · Separate build and deploy jobs; concurrency `pages` with cancel-in-progress false · GitHub's standard Pages pattern; a running deploy is never cut off halfway.
- 2026-12-17 · 29 · CI runs unit tests only, no e2e · art and targets.mind are committed, so CI needs no Chrome (SPEC 29).

## Spec review + fixes (app code) — owner: review subagent — status: done (verified: tsc clean, vitest 75/75, playwright sim+track-plate+track-card+print 12/12; AR taps and camera video checked with a fake-camera probe + screenshot)

Fixes:
- `src/app/game.ts` + `src/app/styles.css`: **AR taps were dead** (MindAR's CSS3DRenderer `<div>` sits on top of the canvas, so canvas listeners never fired) → pointer input now listens on the stage. **Camera video was invisible** (z-index −2 painted under `.stage`'s black background) → `.stage { isolation: isolate }`. Both confirmed with the fake camera (elementFromPoint, real click focuses wires, screenshot shows the feed).
- `src/app/game.ts` arm(): `DeviceMotionEvent.requestPermission()` now runs synchronously in the Arm gesture (it ran after `await import()`, which loses the gesture on iOS) (14.2).
- `src/app/game.ts`: second tap on gyro START no longer resets the bubble/hold timer (idempotent; 11.4, 22).
- `src/app/game.ts`: completing a gyro step resets only the hold timer, not the bubble position (11.4.5 lists no bubble reset).
- `src/app/game.ts`: camera-tilt fallback captures −n_c at START but switches on only if no motion data arrives within 1 s (was: immediately if none at START) (17.7).
- `src/app/game.ts`: R for gravity/calibration comes from `bombRoot.matrix` (17.3); `matrixWorld` lagged a render and was identity before the first one.
- `src/app/game.ts`: landscape overlay shows in scanning/ready/playing in AR, not only playing (14 lists it as a general overlay).
- `src/audio/synth.ts` + game.ts: AudioContext closed on exit (each Arm made a new one; iOS caps them); taps/START/mute re-resume it, also from iOS's `interrupted` state after a phone lock (20).
- `src/ar/mindarTracker.ts` stop(): disposes the renderer and frees its WebGL context; clears `video` so MindAR's never-removed resize listener is a no-op.
- `src/app/game.ts` exit(): clears the dial-repeat timer and abort hold; a motion permission or wake-lock request that resolves after exit no longer starts listening / holds the lock.
- `src/app/hud.ts`: scan hint innerHTML, clock and status text are only written when they change (scan hint was rewritten every frame).
- `src/app/settings.ts`: `saveSettings` stores only the SPEC 21 fields (was persisting attempt and sim/test/debug flags).
- `tests/e2e/sim.spec.ts`: +2 tests: Next round → Back to setup → Arm again (one stage/HUD/canvas, taps still work); gyro START idempotent.

Not fixed (and why):
- `tests/e2e/track-plate.spec.ts` has no AR tap/video check; worth adding (outside my edit scope): after `ready`, a real `page.mouse.click` on a module should set `focused`.
- Sim mode without WebGL shows the generic "camera could not start" text, not "This browser can't show 3D" (dev-only mode).
- If MindAR's `start()` fails after it got the camera stream, its `stop()` throws before stopping the tracks (vendored code); the camera stays on until reload.
- Mouse pointerup outside the stage (desktop AR only) can leave a stale pointer that blocks later taps; touch has implicit capture, so phones are fine.
- After a reload mid-round, the HUD (clock) stays hidden in scanning until the plate is found again, while the clock runs. SPEC is silent.
- Track-plate run logs one 404 from the page (pre-existing, not investigated).

Decisions:
- 2026-12-17 · 18 · Tap input listens on the stage container, not the WebGL canvas · MindAR stacks its CSS3DRenderer `<div>` over the canvas, which swallowed every tap in AR mode.
- 2026-12-17 · 11.4 · Completing a gyro step resets the hold timer only; the bubble stays where it is · SPEC lists every reset case and this is not one.
- 2026-12-17 · 17.7 · Camera-tilt fallback g is captured at START and applied after 1 s without motion data · matches "no events within 1 s of START" without losing the START pose.
- 2026-12-17 · 17.8 · Landscape overlay shows in scanning, ready and playing (AR only) · SPEC 14 qualifies only the lost overlay as playing-only.

---

# Batch 2 (2026-12-17): Chinese, landscape, phone-readable manual — status: all merged into main

Shared core (lead, done): `src/i18n/lang.ts` (Lang = en | zh-Hans | zh-Hant, LANG_LABELS, parseLang, pick),
`src/i18n/detect.ts` (?lang= → localStorage `arbomb:lang` → browser language), `src/i18n/glossary.ts`
(shared vocabulary: roles, modules, colours, glyphs, tools, lock icons, terms; `toolLabel`). Both the app
and the manual MUST take these words from the glossary. Each workstream works in its own git worktree;
the lead merges. Put decision lines in your own section below (the lead moves them to DECISIONS.md).

## W1 App UI in Chinese — owner: i18n-app subagent — status: done, merged into main (verified: tsc clean; vitest 85/85 incl. new i18n-app test; playwright sim 10/10 incl. 3 new zh tests; screenshots checked in both scripts)

- Files: src/i18n/app.ts (new), src/i18n/glossary.ts (append only: BOMB_LABEL, COLOR_TAG, PAPER), src/main.ts, src/app/{setup,hud,game}.ts, src/app/styles.css, src/ar/{tracker,mindarTracker}.ts, src/render/{textures,modules,bombView}.ts, tests/unit/i18n-app.test.ts, tests/e2e/sim.spec.ts
- Not verified: CJK fonts on real iOS/Android.
- Decisions:
  - 2026-12-17 · 14.1 · Language picker is a three-button segment above the title; switching keeps unsaved form edits · choice visible first, a mistap costs nothing
  - 2026-12-17 · 21 · Language stored only under `arbomb:lang`, not in `arbomb:settings` · keeps saveSettings to the SPEC 21 fields; ?lang= still wins on load
  - 2026-12-17 · 19.3 · Words on the 3D bomb are translated (SEND 发送/送出, START 开始/開始, SERIAL NO. 序列号/序列號); serial, ICE/VOX, codes stay Latin · they must match the manual's words
  - 2026-12-17 · 19.6 · Chinese colour tags show 红 蓝 黄 白 黑 instead of R/B/Y/W/K · a Chinese player says the colour word
  - 2026-12-17 · 16 · TrackerError gains kind `no-camera`, split from `camera-failed` · errors are translated by kind and the two had different texts
  - 2026-12-17 · 14.1 · "New game night" is 换新的游戏代码 / 換新的遊戲代碼 · literal "game night" reads oddly; the confirm explains the new manual

## W2 Chinese manual + print pages, phone-readable manual — owner: manual subagent — status: done, merged into main (verified: tsc clean; vitest incl. new i18n-rules test; playwright print 7/7; 3,000 generated codes + worst-case fixture fit page 1 in print; PDFs viewed as images in en/zh-Hans/zh-Hant; phone screenshots at 390x844)

- Files: src/i18n/rules.ts, src/print/strings.ts, src/print/worstCase.ts, tests/unit/i18n-rules.test.ts (new); src/print/{base.css,common.ts,manual-entry.ts,manual.css,manual.ts,print-entry.ts,sheets.ts,wiresMap.ts}, tests/e2e/print.spec.ts
- Still 6 manual pages + 4 sheet pages in every language. Lead switched BTN to the glossary's BOMB_LABEL at merge.
- Open wording note: Taiwan players usually say 序號 rather than 序列號 (TERM.serial unchanged).
- Decisions:
- 2026-12-17 · 25 · `?lang=en|zh-Hans|zh-Hant` on manual.html and print.html, default detectLang(); switcher in the screen-only note keeps `code` and saves the choice · per batch-2 brief
- 2026-12-17 · 25 · Chinese rule text lives in src/i18n/rules.ts, built from the same rule data; src/game/ stays English · game core stays pure and its English text tested
- 2026-12-17 · 25 · Chinese names the bomb's buttons as the app draws them (glossary BOMB_LABEL: 发送/送出, 开始/開始) and tools as 保险丝（FUSE） · players match screen and printed cards
- 2026-12-17 · 25.2 · Phone layout under 700px: one column, 18px+ text (CJK 19px), sticky contents bar, page-4 twist box hidden on screen · owner asked for a manual readable on a phone
- 2026-12-17 · 25.2 · Printed text raised (body 12.5pt, page 1 11pt, wires map 12.5/13px, sentences 9.8pt); still 6 pages · fits the worst-case text fixture with ≥62px spare
- 2026-12-17 · 25.2 · Wires-map text wrapped by canvas-measured width with the page font; CJK breaks between characters; "(A, E or U)" kept together · exact fit across fonts and languages
- 2026-12-17 · 25.2 · Twist explanation moved into the twist-box heading; "Cut exactly one wire…" moved into the wires intro · frees page-1 space for bigger text
- 2026-12-17 · 25.2 · Pulse blink diagram drawn as HTML boxes instead of SVG · labels stay readable when scaled on a phone and wrap in any language
- 2026-12-17 · 26.3 · e2e renders a worst-case rule set (src/print/worstCase.ts) in all languages and asserts no overflow · guarantees fit for any code, including typed custom codes

## W3 Landscape play — owner: landscape subagent — status: done, merged into main (verified: tsc clean; vitest; playwright sim+track-plate+track-card all pass incl. landscape-sim (3) and landscape-track-plate (5: landscape tracking, resize refit, phone-style turning camera stream CW/CCW, armed portrait→landscape); rotation tests fail with the refit listeners disabled)

- Landscape overlay removed; gyro physics runs in both orientations.
- gravity.ts: deviceToScreen/screenAngle/normAngle; DeviceMotion device frame → screen/camera frame; calibration kept across rotation.
- mindarTracker.ts: mind.resize() on resize, orientationchange, screen.orientation change, video resize, plus 150/400/1000 ms re-runs; ?debug=1 shows video size + angle.
- styles.css: compact landscape HUD, scan hint, ready panel, two-column end screen (orientation: landscape and max-height ≤ 540 px).
- Needs a real phone: stream flip timing on iOS/Android; bubble direction in both landscape directions; side notch insets; brief "plate out of view" flash while turning.
- Decisions:
  - 2026-12-17 · 17 · Device→camera gravity: components rotated by +screen angle (frame by −angle); angle from screen.orientation.angle, else window.orientation · DeviceMotion is in the device frame while MindAR's camera frame follows the screen
  - 2026-12-17 · 17.5 · Sign calibration is not reset on rotation · dot(n_c, g_c) is rotation-invariant and the sign is a browser property
  - 2026-12-17 · 16.2 · No width/height constraints on MindAR's camera request · the browser already rotates the stream, tracking cost grows with input size, and the constraints are inside vendored code
  - 2026-12-17 · 16.2 · Call MindAR resize() on resize/orientationchange/screen.orientation change/video resize, plus 150/400/1000 ms later · MindAR only listens to window resize and phones flip the stream after the window
  - 2026-12-17 · 15 · Landscape layout applies to orientation: landscape and max-height ≤ 540 px · phone landscape only; desktop sim windows keep the normal HUD
  - 2026-12-17 · 18 · Rotation that drops tracking clears module focus like any plate loss · same rule as SPEC 16.3
