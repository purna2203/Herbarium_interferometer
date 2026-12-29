# Herbarium Interferometer — Phase 01 Audit Report

Date: 2026-12-29
Repository: `https://github.com/purna2203/Herbarium_interferometer`
Baseline Commit: `d97643f` (`docs: update control instructions in UI for prism and beam movement`)

## 1. Existing File Inventory
- `index.html` (82 lines) — Single-page layout with HUD (`#scoreValue`, `#bestValue`, `#waveValue`, `#livesValue`), `#gameCanvas` (900x600), Main Menu, Pause Menu, Game Over Menu.
- `style.css` (252 lines) — Dark emerald/brass CSS variables, glassmorphism overlay cards, responsive aspect-ratio stage.
- `script.js` (1256 lines) — Monolithic IIFE containing game loop, input handling, rendering, spawning, collision, and UI bindings.
- `README.md` (1 line) — Placeholder title only.

## 2. Preserved Core Identity & Working Mechanics
- Victorian botanical conservatory with arched glass mullions, ironwork, hanging vines, flowers, terracotta planters, glowing Erlenmeyer flask, specimen jar, and test-tube stand.
- Glowing central crystal payload with bobbing animation, circular HP ring, hit flash, and pedestal glow.
- Left & right brass/emerald interferometer devices with animated blue (L->R) and purple (R->L) continuous energy waves and interference ripples.
- Destructive wave cancellation (`Space`) canceling active shadow thorns with glowing shockwave rings and cooldown.
- Tiltable brass horizontal beam below the crystal (`ArrowLeft` / `ArrowRight`).
- Player prism (`WASD` / `ArrowUp` / `ArrowDown` / Mouse / Touch) intercepting shadow thorns and collecting golden/cyan botanical spores.
- Combo multiplier, screen shake, particle bursts, and `localStorage` best score.

## 3. Issues & Opportunities Identified
1. **Unused state variable:** `lives` is initialized/reset but never decremented; crystal HP percentage is used instead.
2. **Non-interactive beam:** `beam.angle` tilts visually but does not physically deflect or shatter incoming thorns.
3. **Timer drift on pause/resume & tab blur:** `dt` is clamped to `0.05s`, but `visibilitychange` does not auto-pause active runs.
4. **No audio:** Zero sound effects or ambient conservatory audio.
5. **No settings, level select, campaign progression, victory screen, or boss encounters.**
6. **Single enemy & two basic spore types:** Limited depth across waves.
7. **No mobile action buttons:** Touch devices can drag the prism, but cannot tilt the beam or trigger Spacebar destructive interference.
8. **No automated validation/test harness.**
9. **Pointer stickiness:** Moving the mouse briefly keeps pulling the prism after stopping until a keyboard movement key is pressed.
10. **HiDPI / DPR scaling:** Canvas draws at fixed 900x600 CSS-scaled bitmap rather than scaling sharply with `devicePixelRatio`.
11. **Zero accessibility extras:** No reduced-motion toggle, no live region announcements, no visible keyboard focus rings.

## 4. Technical Strategy
- Retain zero-dependency vanilla HTML5 Canvas, CSS3, and JavaScript (compatible with both `file://` and local HTTP servers).
- Split logic cleanly into modular classic scripts loaded in deterministic order under the `window.Herbarium` namespace, with CommonJS export guards so Node.js (`v24.8.0`) can run unit/integration tests directly.
- Maintain 100% playable build after every commit across 20 phases (40 local commits).
