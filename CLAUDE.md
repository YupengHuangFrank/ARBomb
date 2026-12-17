# CLAUDE.md

You are building **AR Bomb Defusal**, a phone web game played with printed paper. `SPEC.md` is the complete build spec. Read it fully before writing code. It decides almost everything; do not re-decide what it settles.

## How to work

1. Build the milestones in `SPEC.md` section 27 **in order** (M0 → M7; M8 is optional). Do not start a milestone until the previous one's "done when" checks pass.
2. After each milestone: run `npm test` (and `npm run test:e2e` from M3 on), update `README.md`, commit with a message like `M2: rule generator + balance tests`.
3. If something is not covered by `SPEC.md`, choose the simplest option that fits the spec, implement it, and add one line to `DECISIONS.md` (`date · section · decision · reason`). Do not stop to ask unless a choice would change gameplay rules or the printed manual.
4. If the spec turns out to be wrong in practice (an API differs, a test vector contradicts the rules), fix it in the smallest way, log it in `DECISIONS.md`, and update `SPEC.md` so it stays the source of truth.

## Hard rules

- `src/game/` is pure TypeScript: no DOM, no three.js, no `Math.random`, no `Date.now`. All randomness goes through `rngFor(key)` with the exact keys in SPEC section 7.
- The `CLASSIC-00` rules and the 24 test vectors (SPEC 26.1) must always pass. Never edit a vector to make a test pass.
- Never `npm install mind-ar`. Use `npm run vendor:mindar` (SPEC 5); the npm package pulls the native `canvas` module, which breaks on Windows.
- Keep `three` at exactly `0.160.1` (MindAR imports `sRGBEncoding`, removed in r162).
- Rule answers use integers (frequencies in hundredths, times in ms). No float comparisons.
- The phone UI never reveals rules, answers or twists, except in `?debug=1`.
- Don't add dependencies beyond SPEC section 3 without logging why in `DECISIONS.md`.

## Testing without a phone

- `?sim=1` runs the whole game in a desktop browser with a virtual plate (keys: L lost, arrows tilt, 1–6 tool cards).
- `?test=1` exposes `window.__game` for Playwright.
- Tracking is tested for real with Chrome's fake camera fed by `tests/fixtures/*.y4m` (`npm run fakecam`).
- Target compilation runs headless (`npm run targets`). Rerun it whenever art changes, and commit `public/targets/targets.mind`.

## Environment notes

- The owner develops on **Windows**. Use cross-platform Node scripts (no bash-only commands, no hard-coded `/` path assumptions; use `node:path`). `tar` is built into Windows 10+.
- Playwright: use `channel: 'chrome'` when Google Chrome is installed, otherwise run `npx playwright install chromium`.
- Phones need HTTPS for the camera: `npm run dev` serves `https://<LAN-IP>:5173` with a self-signed certificate. The phone must accept the warning once.

## Commands

```
npm run vendor:mindar   # once, then whenever vendor files are missing
npm run dev             # HTTPS dev server on the LAN
npm test                # unit tests
npm run art             # regenerate plate and card art
npm run targets         # compile art into public/targets/targets.mind
npm run fakecam         # build fake-camera fixtures for tracking tests
npm run test:e2e        # Playwright (sim + tracking + print)
npm run build           # production build to dist/
```

## Definition of done for the whole project

All milestones M0 to M7 pass their checks, the site is deployed to GitHub Pages, and `README.md` explains to a non-programmer how to print the materials, start a game night with a new code, and play.
