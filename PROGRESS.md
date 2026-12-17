# Progress (shared by everyone working on this repo)

Each workstream owns its section. Update only your own section: status, what is done, what is left, and any decision not covered by `SPEC.md` (the lead copies those into `DECISIONS.md`). Keep entries short. Do not run `git commit`; the lead commits.

Status values: `todo` · `in progress` · `blocked: <why>` · `done (verified: <how>)`

## Lead: app core (sim + AR wiring, HUD, input, audio, tests) — status: in progress

- [x] M0 scaffold, vendored MindAR (SHA-256 verified)
- [x] M1–M2 game core, classic rules, 24 vectors, rule generator, balance/invariant tests (75 unit tests green)
- [x] M3 art (`npm run art`), targets compiled headless (`public/targets/targets.mind`, 8 targets), fake-camera fixtures
- [ ] Renderer (`src/render/`): bomb, modules, tools — written, not yet run
- [ ] App state machine, HUD, tap input, sim tracker, MindAR tracker, gravity, audio, persistence, test hooks
- [ ] E2E: sim (#1–#3), tracking (#4, #5)
- [ ] M7: deploy workflow, README for non-programmers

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
