# Final Fantasy Resonance — Automated & Real Browser QA Report (`docs/QA_REPORT.md`)

**QA Date:** 2026-12-31  
**Build Under Test:** Clean production `dist/` served via `vite preview` (`http://127.0.0.1:4179/FF-Resonance-Guide/`)

---

## 1. Automated Verification Results (All Green After Final Edit)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript Strict Check | `npm run typecheck` (`tsc -b`) | **PASS** — `0` errors |
| ESLint | `npm run lint` (`eslint .`) | **PASS** — `0` errors, `0` warnings |
| Unit Tests | `npm test` (`vitest run`) | **PASS** — **15 / 15** passed (storage sanitization, prototype-pollution rejection, 512 KiB cap, 16 KiB UTF-8 clamp, export/import round-trip, strict `guideSlug`, null-prototype `checked`, two-tab transactional cloud-write conflict/merge/`force: true`, Playstyle Mode trackable/cutoff filtering, spoiler parser, and exact 1:1 `firestore.rules` ↔ 155-ID parity) |
| Production Build + Postbuild | `npm run build` | **PASS** — `dist/index.html` & byte-identical `dist/404.html`, strict 10-directive parsed CSP, `0` inline `<style>` / `<script>` bodies, self-hosted Latin/Latin-Ext `@fontsource/*` only (`31.77 kB` CSS / `6.62 kB` gzip; `172.80 kB` entry / `49.73 kB` gzip) |
| Data Integrity Audit | `npm run audit:data` | **PASS** — 155 unique trackables aligned 1:1 with `firestore.rules`, 20 stops, 26 Visions, 9 Espers, 33 Sub Quests, 15 Cave Masters, 12 Legendary Arms, 8 Adamantite, 40 Trophies (`1,000G` Xbox sum), `0` placeholders |
| Missables & Spoiler Audit | `npm run audit:missables` | **PASS** — All 6 cutoff gates, Ch. 1/3 chests, Ch. 5–7 Airship budgets (`99k`/`318k`/`420k`), Ch. 4/5 lock-ins, v1.0.2.0 Colosseum fix, `0` spoiler leaks across `src/data/*.ts` and `src/components/**/*.tsx` |
| Search & Chunk Isolation Audit | `npm run audit:search` | **PASS** — 25 search probes, 14 spoiler-safe non-leak invariants, lazy data chunks + `firebase` isolated (`0 B` cold load) |
| Production Dependency Hygiene | `npm audit --omit=dev --audit-level=high` | **PASS** — `0` vulnerabilities |
| Player-Voice & Earned-Jargon Scan | `node ff-guides-orchestration/scripts/audit-player-voice.mjs FF-Resonance-Guide --check` | **PASS** — **`0` copy candidates** (including *Final Fantasy Resonance* earned-jargon chapter gates) |

---

## 2. Real Headless Chromium Browser QA & `axe-core` WCAG 2.1 AA Results

Tested with Playwright headless Chromium + `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`).

### Viewport & Layout Checks
| Viewport & Theme | View | Visible `<h1>` | Horizontal Overflow | Native `<dialog>` | Console / Page / Network Errors |
| --- | --- | :---: | :---: | :---: | :---: |
| Desktop `1440×900` (Dark) | Walkthrough | `1` | `0 px` | `0` | `0 / 0 / 0` |
| Desktop `1440×900` (Light) | Walkthrough | `1` | `0 px` | `0` | `0 / 0 / 0` |
| Tablet `768×1024` (Light) | Walkthrough | `1` | `0 px` | `0` | `0 / 0 / 0` |
| Mobile `390×844` (Dark) | Walkthrough | `1` | `0 px` | `0` | `0 / 0 / 0` |
| Mobile `390×844` (Dark) | Quests, Shards & Radar (SVG) | `1` | `0 px` | `0` | `0 / 0 / 0` |

### Cold-Load Network Proof
- Initial scripts downloaded on Walkthrough load: `["theme-init.js", "index-dZ7MQR6r.js", "vendor-BgWCUZd2.js"]` — **`0 B` Firebase SDK** and **`0 B` lazy encyclopedia chunks** on cold load.

### Interactive Flows Verified End-to-End
- **Playstyle Modes:** `Story / Casual` hides `Postgame` stops/tabs; `True 100%` exposes all 20 stops and Ch. 5–7 Airship rotating shop cutoff gates.
- **Checkboxes, Reload Persistence & Inline Boss Disclosure:** Checked first walkthrough stop, expanded inline collapsible boss guide (`1` open `<details>`), reloaded page, confirmed checked state persisted across reload.
- **Global Search (`Ctrl+K`) & Spoiler Protection:** Searching `Ultima Weapon` while Spoiler-Safe is ON leaks zero occurrences of `"Ultima Weapon"`; searching `Belmodar` resolves immediately; `Escape` closes dialog cleanly.
- **Auth Modal (Password-Manager-Safe Portal):** Clicking `Device Save` opens portaled `role="dialog"` (`0` native `<dialog>` elements), displays local-only message, closes cleanly on `Escape`.
- **Topbar Focus Mode & Mobile Drawer Focus Management:** Desktop topbar Focus Mode toggles `aria-pressed="true"/"false"`; opening mobile/tablet drawer moves keyboard focus directly inside `#res-nav-rail`.
- **Personal Scratchpad:** Typed notes and verified debounced `blur` flush with `KB` readout.

### `axe-core` WCAG 2.1 AA Scans (`0` Violations Across All 10 Scans)
- Desktop Dark: `walkthrough` (`0`), `visions-party` (`0`), `quests-world` (`0`), `arms-gear` (`0`), `bestiary` (`0`), `trophies` (`0`).
- Desktop Light: `walkthrough` (`0`), `visions-party` (`0`), `arms-gear` (`0`).
- Mobile `390×844` Dark: `walkthrough` (`0`).

### Visual Screenshot Audit (8 / 8 Visually Inspected)
- `01-walkthrough-desktop-dark.png` & `05-walkthrough-desktop-light.png`: Calm single-hairline 3-surface hierarchy, crisp Cinzel/Inter/JetBrains Mono contrast, clean left Crystal Navigation Rail with `Overall Progress`, Playstyle badge, `Current Bookmark`, and crimson `Cutoff Watch`.
- `02-svg-combat-loop-dark.png` & `06-svg-combat-loop-light.png`: `CombatAndResonanceLoopSvg` verified crisp in Dark & Light — concentric diamond-in-blue-ring `SELECT RESONANCE` wheel with 4 vertex pips, zero cross-cutting strokes, zero text clipping.
- `03-svg-lapis-progression-dark.png`: `LapisProgressionAndCutoffsSvg` verified crisp — symmetric padding on all 10 chapter nodes, clean connectors and legend, zero overlap.
- `04-svg-arms-adamantite-dark.png`: `EndgameArmsAndAdamantiteSvg` verified crisp — `AILEEN'S FORGE — Enterprise (Ch. 6+)` accurate and aligned across both tracks.
- `07-walkthrough-tablet-light.png` & `08-walkthrough-mobile-dark.png`: Clean responsive wrapping, zero horizontal overflow, clear `8th Hero [reveal]` spoiler chip.
