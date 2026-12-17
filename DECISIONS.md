# Decisions

Choices not covered by `SPEC.md`, one line each: `date · section · decision · reason`.

- 2026-12-17 · 3 · Vite dev/preview drop the basic-ssl plugin when `ARBOMB_HTTP=1` (used by Playwright and headless scripts) · `http://localhost` is already a secure context, and self-signed HTTPS complicates headless automation.
- 2026-12-17 · 3 · `tsconfig` type-checks `src/` and `tests/unit/` only; Playwright specs and config files are transpiled by their own runners · avoids adding `@types/node`, which section 3 does not list.
