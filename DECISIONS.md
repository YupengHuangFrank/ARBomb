# Decisions

Choices not covered by `SPEC.md`, one line each: `date · section · decision · reason`.

- 2026-12-17 · 3 · Vite dev/preview drop the basic-ssl plugin when `ARBOMB_HTTP=1` (used by Playwright and headless scripts) · `http://localhost` is already a secure context, and self-signed HTTPS complicates headless automation.
- 2026-12-17 · 3 · `tsconfig` type-checks `src/` and `tests/unit/` only; Playwright specs and config files are transpiled by their own runners · avoids adding `@types/node`, which section 3 does not list.
- 2026-12-17 · 25.2 · Glyph grid keeps the fixed GLYPHS order (not sorted by number) · same shape sits in the same place in every manual
- 2026-12-17 · 25.2 · Wires map shows each check as 'CHECK n: IS THIS TRUE?' with conditions, YES arrow to the action, NO arrow down; full rule sentences printed under the map as text · keeps the map compact and the sentences searchable/testable
- 2026-12-17 · 25.2 · Page 4 adds a top-down bomb sketch (serial back, batteries left/right, ICE/VOX front, FRONT = black bar on the plate) · visual aid for the edgework text already in SPEC 10.1/25.2
- 2026-12-17 · 25.1 · Score sheet lists the SPEC 9.4 scoring rules under the table · players record scores by hand
- 2026-12-17 · 25 · Missing/invalid ?code falls back to CLASSIC-00 with a red screen-only note · per task brief
- 2026-12-17 · 26.3 · print e2e uses page.pdf({ preferCSSPageSize: true, printBackground: true }) · without it Playwright ignores @page landscape
- 2026-12-17 · 30 · .glb is exported standard Y-up; `loadCasing` rotates +90° about X and scales 1/0.254 · keeps the file correct in any glTF viewer while giving Z-up bomb space in game.
- 2026-12-17 · 30 · Anchors are returned unparented, identity rotation, position in bomb space (not children of the scaled model) · attaching modules to them never inherits the 1/0.254 scale or axis rotation.
- 2026-12-17 · 30 · Serial, battery and indicator anchors sit on their face at mid-height z = 0.07 · SPEC gives x/y only for these; face centre height is the neutral attach point.
- 2026-12-17 · 30 · `loadCasing` returns null if `Casing` or any of the 15 anchors is missing · a restyled model that lost an anchor falls back to the procedural casing instead of breaking.
- 2026-12-17 · 30 · Casing detail: two overlapping bevelled shells give a lid seam at z ≈ 0.03, plus 8 hex bolts (2nd material `BoltSteel` #9aa3ab) on the side faces outside edgework zones; top face flat · rugged look without touching slot or edgework areas.
- 2026-12-17 · 24 · Shape outlines are 3 px at compile size, not 2 px · section 24 also says no line thinner than 3 px at compile size; the stricter rule wins.
- 2026-12-17 · 11.2 · Key glyphs use stroke width 8 on the 100-unit grid (Appendix B), not 10 · at 10 the Spiral clogs into a blob on the key texture.
- 2026-12-17 · 11.3 · The pulse lamp has no point light, only emissive colour · light spilling onto the hood exterior revealed the colour from the Defuser's seat.
- 2026-12-17 · 8/21 · The attempt number is kept in sessionStorage (`attempt:{CODE}:{T}:{R}`) · a reload during attempt 2+ must resume the same round record.
- 2026-12-17 · 14 · In ready, losing the plate returns to the scanning phase (same UI as spec: bomb hidden, hint shown) · one code path for "plate not yet found".
- 2026-12-17 · 17.8 · The landscape overlay only applies in AR mode, not ?sim=1 · desktop sim windows are landscape by nature.
- 2026-12-17 · 22 · The AR wrapper calls getUserMedia once before MindAR (and fetches targets.mind into a blob URL) · MindAR swallows both errors, so this is how the spec's error messages get shown.
- 2026-12-17 · 23 · Sim keys: ArrowRight raises the right edge, ArrowUp raises the back edge, so the bubble moves the way the arrow points; the sim camera auto-fits the plate to the window aspect · portrait test viewports cut the bomb off otherwise.
- 2026-12-17 · 26.2 · `act(moduleId, action)` takes engine actions (`{ t: 'cutWire', pos }` etc., `gyroHold` maps to a completed hold step) or `act(id, 'cutWire', 2)`; extra test-only helpers `arm`, `debugScreenPoint`, `holdCard` · lets E2E drive real pointer taps too.
- 2026-12-17 · 5 · `vite.config.ts` pre-bundles three, its addons and MindAR's CSS3DRenderer import · otherwise Vite's first-load dependency discovery reloads the page mid-test.
- 2026-12-17 · 27 · The milestone M3 tracking test needs the app's Arm → ready flow, so the app core (M4/M5) was built before M3 was signed off · the spec's milestone order has that dependency.
- 2026-12-17 · 5 · Vite aliases `node-fetch` to an empty module and scans only index/manual/print for dependencies · MindAR's compiler references node-fetch on a Node-only path, which made the dev server log a resolve error.
- 2026-12-17 · 29 · Workflow uses actions/checkout@v7, setup-node@v7, configure-pages@v6, upload-pages-artifact@v5, deploy-pages@v5 · latest major tags on GitHub as of today.
- 2026-12-17 · 29 · Separate build and deploy jobs; concurrency `pages` with cancel-in-progress false · GitHub's standard Pages pattern; a running deploy is never cut off halfway.
- 2026-12-17 · 29 · CI runs unit tests only, no e2e · art and targets.mind are committed, so CI needs no Chrome (SPEC 29).
- 2026-12-17 · 18 · Tap input listens on the stage container, not the WebGL canvas · MindAR stacks its CSS3DRenderer `<div>` over the canvas, which swallowed every tap in AR mode.
- 2026-12-17 · 11.4 · Completing a gyro step resets the hold timer only; the bubble stays where it is · SPEC lists every reset case and this is not one.
- 2026-12-17 · 17.7 · Camera-tilt fallback g is captured at START and applied after 1 s without motion data · matches "no events within 1 s of START" without losing the START pose.
- 2026-12-17 · 17.8 · Landscape overlay shows in scanning, ready and playing (AR only) · SPEC 14 qualifies only the lost overlay as playing-only.
2026-12-17 · 14.1 · Language picker is a three-button segment above the title; switching keeps unsaved form edits · choice visible first, a mistap costs nothing
2026-12-17 · 21 · Language stored only under `arbomb:lang`, not in `arbomb:settings` · keeps saveSettings to the SPEC 21 fields; ?lang= still wins on load
2026-12-17 · 19.3 · Words on the 3D bomb are translated (SEND 发送/送出, START 开始/開始, SERIAL NO. 序列号/序列號); serial, ICE/VOX, codes stay Latin · they must match the manual's words
2026-12-17 · 19.6 · Chinese colour tags show 红 蓝 黄 白 黑 instead of R/B/Y/W/K · a Chinese player says the colour word
2026-12-17 · 16 · TrackerError gains kind `no-camera`, split from `camera-failed` · errors are translated by kind and the two had different texts
2026-12-17 · 14.1 · "New game night" is 换新的游戏代码 / 換新的遊戲代碼 · literal "game night" reads oddly; the confirm explains the new manual
2026-12-17 · 17 · Device→camera gravity: components rotated by +screen angle (frame by −angle); angle from screen.orientation.angle, else window.orientation · DeviceMotion is in the device frame while MindAR's camera frame follows the screen
2026-12-17 · 17.5 · Sign calibration is not reset on rotation · dot(n_c, g_c) is rotation-invariant and the sign is a browser property
2026-12-17 · 16.2 · No width/height constraints on MindAR's camera request · the browser already rotates the stream, tracking cost grows with input size, and the constraints are inside vendored code
2026-12-17 · 16.2 · Call MindAR resize() on resize/orientationchange/screen.orientation change/video resize, plus 150/400/1000 ms later · MindAR only listens to window resize and phones flip the stream after the window
2026-12-17 · 15 · Landscape layout applies to orientation: landscape and max-height ≤ 540 px · phone landscape only; desktop sim windows keep the normal HUD
2026-12-17 · 18 · Rotation that drops tracking clears module focus like any plate loss · same rule as SPEC 16.3
