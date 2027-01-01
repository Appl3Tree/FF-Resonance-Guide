# Multi-Pass Pre-Publish Review & Remediation Log — `FF-Resonance-Guide`

**Status:** **All Critical, High, Medium, and targeted Low findings resolved (`0` unresolved Critical, High, or Medium findings).**  
**Scope:** Independent 6-persona pre-publish review across Full-Stack Wiring, UI/UX & SVG Geometry, FF 100% Completionist Fact-Check & Spoiler Safety, Application Security, Performance, and QA & Accessibility, plus transactional Firestore cloud-write revision guarding.

---

## Executive Summary

| Review Pass / Persona | Critical | High | Medium | Low | Resolved | Open (C/H/M) |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Pass 1 — Senior Full-Stack Developer (+ Transactional Cloud Guard)** | 0 | 4 | 4 | 1 | 9 / 9 | **0** |
| **Pass 2 — Principal UI/UX Designer, Calmness & SVG Geometry** | 0 | 2 | 3 | 1 | 6 / 6 | **0** |
| **Pass 3 — Veteran FF 100% Completionist & Fact-Checker** | 0 | 3 | 2 | 1 | 6 / 6 | **0** |
| **Pass 4 — Application Security Engineer** | 0 | 1 | 3 | 4 | 8 / 8 | **0** |
| **Pass 5 — Performance Engineer** | 0 | 0 | 1 | 2 | 3 / 3 | **0** |
| **Pass 6 — QA & Accessibility Engineer** | 0 | 3 | 1 | 1 | 5 / 5 | **0** |
| **Total (cross-pass overlap noted where two personas flagged the same surface)** | **0** | **13** | **14** | **10** | **37 / 37** | **0** |

> **Canonical Invariants Preserved:** All **155 / 155** trackable IDs remain in strict 1:1 parity between `src/data/trackables.ts` and `firestore.rules`, zero inline `style=` attributes exist, zero `dialog.showModal()` calls exist, zero `any` types exist, and zero developer/meta words appear in player-facing UI copy.

---

## Pass 1 — Senior Full-Stack Developer (Wiring, Sync & State Correctness)

| ID | Severity | Location | Finding | Remediation Applied |
| --- | --- | --- | --- | --- |
| **P1-0** | **High** *(Hardening)* | `src/lib/firebase.ts`, `src/hooks/useGuideProgress.ts`, `tests/guide.test.ts` | Concurrent two-tab / multi-device cloud writes could overwrite a newer remote revision because `saveCloudGuideState` performed an unconditional `setDoc`. | Upgraded `saveCloudGuideState` to Firestore `runTransaction` with pure exported helper `evaluateCloudWriteRevision(existingCloudState, expectedCloudUpdatedAt, force)`. Tracked `lastSeenCloudUpdatedAtRef` in `useGuideProgress.ts` across hydration, debounced pushes, and manual syncs; on revision mismatch, aborted without writing and opened `SyncConflictModal`. Added multi-tab conflict + merge + `force: true` unit tests in `tests/guide.test.ts`. |
| **P1-1** | **High** | `src/hooks/useGuideProgress.ts:216-276` | Dismissing `SyncConflictModal` via **Later** and continuing to check items or edit notes caused `resolveConflict` to overwrite newer edits with the frozen `conflict.local` snapshot. | Changed `resolveConflict` to read `stateRef.current` as `latestLocal`, pass `{ force: true }` for `'local'` and `'merge'` (and adopt `conflict.cloud` directly for `'cloud'`), and live-recompute `conflict` diffs inside `commitState` whenever `conflictMetaRef.current !== null`. |
| **P1-2** | **High** | `src/lib/progressAndGate.ts`, `src/components/views/WalkthroughView.tsx`, `src/App.tsx` | Playstyle Mode buttons (`Story / Casual`, `Platinum`, `True 100%`) changed only a 1-line hint; `visibleStops`, checklist items, and `computeCutoffGates` ignored `guideMode`. | Exported `isTrackableInGuideMode(item, mode)` and updated `computeCutoffGates(checked, guideMode)` to omit `gate-ch5/6/7-airship-shop` outside `'true100'`. Renamed middle button to `Platinum / Achievements`, filtered `modeStops`, `cutoffItems`, `extraChecklistItems`, and chapter tabs in `WalkthroughView.tsx` (downgrading Ch. 5's mixed Airship/Tower cutoff to an amber Tower of Mysidia lock-in warning and hiding Ch. 6/7 Airship-only red gates outside `'true100'`), and added the active Playstyle badge to `aside#res-nav-rail`. Covered with unit tests in `tests/guide.test.ts`. |
| **P1-3** | **High** | `scripts/postbuild.mjs`, `dist/` | Prior test build baked dummy `demo-key` / `demo.firebaseapp.com` / `demo-ff9` credentials into `dist/`. | Added demo-placeholder guard in `scripts/postbuild.mjs` that fails builds whenever `apiKey === 'demo-key'`, `authDomain === 'demo.firebaseapp.com'`, or `/^demo-/i.test(projectId)` unless `ALLOW_DEMO_FIREBASE_BUILD=1` is explicitly set. Clean production build executed by main verification pipeline. |
| **P1-4** | **Medium** | `src/App.tsx:99-154` | Navigating away from a jumped stop and returning to `Walkthrough` re-triggered a stale `jumpTarget`, hijacking chapter filter and scroll position. | Cleared `setJumpTarget(null)` in the non-`stopId` branches of `navigateTo` and `syncFromLocation` (`hashchange` / `popstate`). |
| **P1-5** | **Medium** | `src/App.tsx:235-289`, `src/components/views/WalkthroughView.tsx:165-172` | Enabling Focus Mode and switching to another view hid the desktop rail with no visible exit toggle on the other 5 views. | Added a desktop Focus Mode toggle (`hidden lg:inline-flex`) directly in `<header className="res-topbar">` in `src/App.tsx` so Focus Mode is reachable across all 6 views. |
| **P1-6** | **Medium** | `src/data/searchIndex.ts:4-20`, `src/lib/firebase.ts:37-68` | Rejected dynamic-import promises (`cachedDocumentsPromise`, `handlesPromise`) remained cached permanently after transient network loss, and `subscribeAuth` lacked `.catch(...)`. | Reset `cachedDocumentsPromise = null` on `.catch(...)` in `src/data/searchIndex.ts`, reset `handlesPromise = null` on `.catch(...)` in `src/lib/firebase.ts`, and added `.catch(() => { if (!cancelled) callback(null); })` in `subscribeAuth`. |
| **P1-7** | **Medium** | `src/components/svg/EndgameArmsAndAdamantiteSvg.tsx`, `src/components/views/ArmsGearView.tsx`, `src/components/views/BestiaryFarmingView.tsx`, `src/App.tsx` | Two location contradictions (`Gaberada` vs `Enterprise`, `southern Mysidia sea` vs `northwest of Dirnado`) plus missing bidirectional Boss/Drop ↔ Gear cross-links. | Fixed both locations and wired `viewQuery` + `onNavigate(view, stopId?, query?)` between `BestiaryFarmingView` and `ArmsGearView` so Bestiary unique drops/steals jump to and highlight their target gear, and Legendary Arms / Colosseum Adamantite / boss-drop gear rows jump straight into filtered Bestiary tactics. |
| **P1-8** | **Low** | `src/App.tsx:144`, `src/data/walkthroughData.ts:290-295` | `window.history.replaceState` broke browser Back / mobile swipe-back; `tr-21-magicite-hunter` was omitted from walkthrough `relatedTrackableIds`. | Switched `navigateTo` to `window.history.pushState` with both `popstate` and `hashchange` listeners in `src/App.tsx`, and appended `'tr-21-magicite-hunter'` to `wt-04-ch1c-grandport-siren.relatedTrackableIds`. |

---

## Pass 2 — Principal UI/UX Designer, Calmness & SVG Geometry

| ID | Severity | Location | Finding | Remediation Applied |
| --- | --- | --- | --- | --- |
| **P2-1** | **High** | `src/components/views/WalkthroughView.tsx`, `src/App.tsx`, `src/lib/progressAndGate.ts` | Playstyle selector was cosmetic only; `Cutoff Watch` stayed pinned on True 100% Airship gates in Story/Platinum modes; rail lacked playstyle badge. | Resolved alongside **P1-2**: full playstyle filtering on stops, checklists, and cutoff gates + persistent Playstyle badge in `aside#res-nav-rail`. |
| **P2-2** | **High** | `src/App.tsx:368`, `WalkthroughView.tsx`, `VisionsPartyView.tsx`, `ArmsGearView.tsx` | `<SpoilerText>` mounted interactive `<button>` controls inside `<button>`, `<label>`, and `<summary>` ancestors (invalid HTML5 & `axe-core` `nested-interactive`). | Replaced `<SpoilerText>` with plain `formatSpoilerText(...)` inside `Resume Stop` `<button>` (`App.tsx`) and boss/shop `<summary>` rows (`WalkthroughView.tsx`), and refactored spoiler-bearing checkbox cards (`WalkthroughView`, `VisionsPartyView`, `ArmsGearView`) to `<div>` wrappers with dedicated `<label htmlFor>` on `<input>` and adjacent `<SpoilerText>`. |
| **P2-3** | **Medium** | `src/App.tsx:235-289` | Focus Mode toggle was unreachable outside `WalkthroughView`. | Resolved alongside **P1-5**: added desktop Focus Mode button to `header.res-topbar`. |
| **P2-4** | **Medium** | `src/index.css:29-31` | Light Theme `--accent-gold` (`#9c6d14`) fell below WCAG 2.1 AA `4.5:1` (`3.55:1`–`4.30:1`) on badges, spoiler chips, and elevated strips. | Darkened `:root` `--accent-gold` to `#7a530c` (achieving `>= 5.33:1` across cards, elevated strips, spoiler chips, and cutoff cards). |
| **P2-5** | **Medium** | `CombatAndResonanceLoopSvg.tsx`, `LapisProgressionAndCutoffsSvg.tsx`, `src/index.css`, `VisionsPartyView.tsx`, `QuestsWorldView.tsx`, `ArmsGearView.tsx` | Step 4 ring/diamond/pip overlap in `CombatAndResonanceLoopSvg`, tight right margin and 4th-line bottom padding in `LapisProgressionAndCutoffsSvg`, and `~4px` mobile text scaling on `840px` SVGs. | Re-centered Step 4 geometry (`<circle cx="721" cy="145" r="45" />`, concentric `<polygon points="721,104 771,145 721,186 671,145" />`, vertex pips), shortened `"Colosseum & Castle"` → `"Colosseum · Castle"` and raised 4th-line baselines by `2px` (`109→107`, `233→231`), and added `.res-svg-scroll` (`overflow-x: auto; min-width: 640px` on `.res-svg-shell`) around all 3 schematics. |
| **P2-6** | **Low** | `src/components/views/QuestsWorldView.tsx`, `src/App.tsx` | 18 of 33 Sub Quest cards carried checkboxes without explaining which milestone they tracked; opening the mobile drawer left focus behind the backdrop. | Added subtle muted milestone badges (`Tracks Substory`, `Tracks Vision`, `Tracks Esper`, `Tracks Trophy`, `Tracks Minigame`) on checkable Sub Quest cards in `QuestsWorldView.tsx` and implemented complete drawer focus management in `src/App.tsx`. |

---

## Pass 3 — Veteran FF 100% Completionist & Fact-Checker

| ID | Severity | Location | Finding | Remediation Applied |
| --- | --- | --- | --- | --- |
| **P3-1** | **High** | `src/components/views/ArmsGearView.tsx:65` | Placed Chamber of Arms `"in the southern Mysidia sea"` instead of northwest Dirnado. | Corrected to `"on the island northwest of Dirnado (Airship Chapter 5+)"` matching `walkthroughData.ts`, `bestiaryFarmingData.ts`, and primary sources. |
| **P3-2** | **High** | `src/components/svg/EndgameArmsAndAdamantiteSvg.tsx`, `ArmsGearView.tsx`, `questsWorldData.ts`, `trophiesPlatformsData.ts` | SVG placed Aileen's Forge in `Gaberada (Ch. 6+)` instead of `Enterprise (Ch. 6+)`, and 3 text references omitted that forging starts in Chapter 6. | Corrected SVG label to `Enterprise (Ch. 6+)` and appended `"starting in Chapter 6"` to Aileen's Forge notes in `ArmsGearView.tsx`, `questsWorldData.ts` (*Forger of Wills*), and `trophiesPlatformsData.ts` (`tr-25-weapon-suits-user`). |
| **P3-3** | **High** | `src/data/questsWorldData.ts:582-637` | 10 of 13 Mysidia Radar Treasures (`#3–#5`, `#7–#13`) had generic `"Follow Mysidia Radar ping #N..."` placeholders instead of regions & landmarks. | Replaced all 10 entries with verified regions and landmark directions (`#3` Zoldaad south of Sanctum of Shantotto through `#13` Open sea north of Whirlpool Hollow). |
| **P3-4** | **Medium** | `src/data/walkthroughData.ts`, `src/data/trophiesPlatformsData.ts`, `scripts/audit-missables.mjs` | Chapter 7 finale boss `Umbra` appeared unredacted in `wt-16` `cutoffDetail` and `tr-08-past-glory` `guideTip`; `audit-missables.mjs` scanned only `src/data/*.ts`. | Wrapped both occurrences as `[[SPOILER:Dark Knight|Umbra]]` and extended `scripts/audit-missables.mjs` to recursively parse and scan all `src/components/**/*.tsx` string literals and JSX text nodes. |
| **P3-5** | **Medium** | `src/data/walkthroughData.ts` (`wt-15`, `wt-17`) | Stop 15 referenced `King Gil Snappers` 3 stops before Dragon's Maw / Cactuar Island is introduced; Stop 17 omitted the 3 Tablet Shards inside Crystal Tower. | Updated Stop 15 tip to cite `"farming Gil Snappers north of Salome Cave (or optionally braving Dragon’s Maw in southern Pharm early)"`, and added `"pick up all 3 Tablet Shards along the climb (including one in the Invisible-Path Hall)"` to Stop 17's tower objective. |
| **P3-6** | **Low** | `src/components/views/TrophiesBackupView.tsx:414`, `src/data/walkthroughData.ts:967` | Scratchpad displayed raw `16,384 bytes` cap; Stop 13 shop table abbreviated `Limit Burst` as `LB`. | Updated Scratchpad readout to `${(notesByteCount / 1024).toFixed(1)} / 16 KB` and spelled out `'Starts with 50% Limit Burst / 2× EXP!'` in Stop 13. |

---

## Pass 4 — Application Security Engineer

| ID | Severity | Location | Finding | Remediation Applied |
| --- | --- | --- | --- | --- |
| **SEC-1** | **High** | `.github/workflows/deploy.yml:21,26,59,76` | Unverified `actions/checkout` commit SHA pin and unpinned minor/patch comments across all 4 GitHub Actions. | Pinned all 4 actions to exact verified release SHAs and `# vX.Y.Z` tags: `actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2`, `actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0`, `actions/upload-pages-artifact@56afc609e74202658d3ffba0e8f6dda462b719fa # v3.0.1`, `actions/deploy-pages@d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e # v4.0.5`. |
| **SEC-2** | **Medium** | `src/lib/firebase.ts`, `vite.config.ts`, `scripts/postbuild.mjs` | `VITE_GUIDE_SLUG` env override could redirect Firestore reads/writes to another guide's document in the shared Firebase project. | Hard-pinned `loadCloudGuideState` and `saveCloudGuideState` strictly to `GUIDE_SLUG` (`'ff-resonance'`) and made both `vite.config.ts` and `scripts/postbuild.mjs` fail the build if `VITE_GUIDE_SLUG` is non-empty and `!== 'ff-resonance'`. |
| **SEC-3** | **Medium** | `src/lib/firebase.ts:9-21` | `const ENV = import.meta.env;` forced Vite to serialize every build-time `VITE_*` env variable into the client bundle. | Deleted `const ENV = import.meta.env;` and read each allowlisted key via direct static member expressions (`import.meta.env.VITE_FIREBASE_*`). |
| **SEC-4** | **Medium** | `src/lib/storage.ts:187-260`, `tests/guide.test.ts` | `parseImportJson` returned an unsanitized attacker-controlled `extra` object, accepted missing `guideSlug`, and used prototype-walking `in` operators. | Removed `extra` from `ImportResult`, `exportStateJson`, and `parseImportJson`; replaced `in` checks with `Object.prototype.hasOwnProperty.call(...)`; required `guideSlug === GUIDE_SLUG`. Verified via new unit tests in `tests/guide.test.ts`. |
| **SEC-5** | **Low** | `src/lib/storage.ts`, `src/lib/syncEngine.ts`, `src/hooks/useGuideProgress.ts` | `checked` maps inherited `Object.prototype` (`{}`). | Switched `createEmptyState`, `sanitizeCheckedMap`, `mergeGuideStates`, and `toggleItem` to null-prototype objects (`Object.create(null)`). Verified via `Object.getPrototypeOf(checked) === null` assertions in `tests/guide.test.ts`. |
| **SEC-6** | **Low** | `src/lib/firebase.ts:36-71`, `src/components/ui/AuthSyncModal.tsx` | Sticky rejected `handlesPromise`, unhandled rejection in `subscribeAuth`, unguarded `signOutCloud()`, and unmapped `auth/cancelled-popup-request`. | Cleared `handlesPromise = null` on failure, added `.catch(() => { if (!cancelled) callback(null); })` in `subscribeAuth`, mapped `auth/cancelled-popup-request` in `humanizeAuthError`, and wrapped sign-out in `try/catch` + `busy` state with visible alert feedback in `AuthSyncModal.tsx`. |
| **SEC-7** | **Low** | `.gitignore:3-5`, `scripts/postbuild.mjs:54-62` | `.gitignore` did not ignore `.env.production` / `.env.development`, and `postbuild.mjs` only read `process.env` instead of Vite's `.env*` files. | Updated `.gitignore` to `.env`, `.env.*`, `!.env.example`; updated `scripts/postbuild.mjs` to merge Vite's `loadEnv('production', process.cwd(), 'VITE_')` underneath `process.env`. |
| **SEC-8** | **Low** | `src/hooks/useGuideProgress.ts:104-142`, `src/components/ui/AuthSyncModal.tsx` | `commitState` ran storage/sync side effects inside React's `setState` functional updater without re-verifying `authSeqRef`, and sign-out dropped pending debounced cloud writes. | Computed `next` outside `setState` with an explicit `authSeqRef` / `userRef` guard before side effects, and added `flushAndSignOut()` in `useGuideProgress.ts` wired into `AuthSyncModal`'s `onSignOut` prop. |

---

## Pass 5 — Performance Engineer

| ID | Severity | Location | Finding | Remediation Applied |
| --- | --- | --- | --- | --- |
| **P5-1** | **Medium** | `src/lib/storage.ts`, `src/hooks/useGuideProgress.ts`, `src/components/views/TrophiesBackupView.tsx` | Every Scratchpad keystroke triggered full `<App>` + 40-Trophy re-renders, 3 `localStorage` writes, 3 `TextEncoder` allocations, and redundant 155-item companion-summary loops. | Hoisted singleton `UTF8_ENCODER` in `src/lib/storage.ts`; narrowed `syncCompanionHubSummary` `useEffect` deps in `useGuideProgress.ts` to `[state.checked, state.preferences.guideMode, state.lastVisitedStopId]`; held local `draftNotes` in `TrophiesBackupView.tsx` debounced `250ms` with clean flush on `blur`, `pagehide`, unmount, and backup export. |
| **P5-2** | **Low** | `src/lib/spoilerText.ts`, `src/components/ui/SpoilerText.tsx`, `src/components/views/BestiaryFarmingView.tsx` | Plain strings without spoiler tokens still ran `SPOILER_TOKEN_REGEX`, `SpoilerText` wasn't memoized, and Bestiary search rebuilt normalized haystacks on every keystroke. | Added `if (!input.includes('[[SPOILER:'))` fast path in `parseSpoilerTokens`, wrapped `SpoilerText` in `React.memo`, and memoized `indexedEntries` by `[spoilerSafe]` in `BestiaryFarmingView.tsx`. |
| **P5-3** | **Low** | `src/main.tsx:3-10` | Unscoped `@fontsource/*` imports emitted unused Cyrillic/Greek/Vietnamese subsets and `.woff` fallbacks into CSS and `dist/assets/`. | Trimmed `src/main.tsx` imports to `latin` (and `latin-ext` for Cinzel/Inter weights) subset CSS files only. |

---

## Pass 6 — QA & Accessibility Engineer

| ID | Severity | Location | Finding | Remediation Applied |
| --- | --- | --- | --- | --- |
| **P6-1** | **High** | `src/App.tsx`, `AuthSyncModal.tsx`, `CommandPalette.tsx`, `SyncConflictModal.tsx` | Inline `onClose` arrows caused modal focus `useEffect` hooks to re-run on parent re-renders, stealing keyboard focus out of active inputs. | Stored `onClose` in `onCloseRef` inside all 3 modals so focus effects depend strictly on `[open]` / `[isOpen]`, and memoized all 3 close callbacks with `useCallback` in `src/App.tsx`. |
| **P6-2** | **High** | `src/App.tsx`, `WalkthroughView.tsx`, `VisionsPartyView.tsx`, `QuestsWorldView.tsx`, `ArmsGearView.tsx` | Invalid nested interactive HTML (`<button>` inside `<button>`/`<label>`/`<summary>`, and `<h3>` inside `<label>` on Radar tiers, Jump Rope, Mog Tag, and Airship batches). | Eliminated every nested `<button>` and `<h3>` inside `<label>`/`<button>`/`<summary>` across all 5 files using `formatSpoilerText` inside `<button>`/`<summary>` and `<div>` + `<label htmlFor>` checkbox containers. |
| **P6-3** | **High** | `src/index.css:26-109` | Light Theme `--accent-gold` (`3.55:1`–`4.05:1`), Light rail `--accent-emerald` (`4.38:1`), and Light/Dark `--border-strong` / `--svg-line` non-text contrast (`1.98:1`–`2.83:1`) fell below WCAG 2.1 AA thresholds. | Updated `:root` tokens (`--accent-gold: #7a530c`, `--accent-emerald: #0d6b44`, `--border-strong: #647b9e`, `--svg-line: #5d7496`) and `.dark` tokens (`--border-strong: #4d6b9a`, `--svg-line: #5d7cb0`) to pass WCAG AA text (`>= 4.5:1`) and non-text (`>= 3.0:1`) contrast. |
| **P6-4** | **Medium** | `src/App.tsx:129-327` | Mobile / Focus-Mode navigation drawer lacked initial focus move, `Tab`/`Shift+Tab` trap, focus restoration, `role="dialog" aria-modal="true"`, and `lg:` resize auto-close. | Added `menuBtnRef`, `drawerCloseBtnRef`, `railRef`, focus move to `Close` on open, `Tab`/`Shift+Tab` focus trap inside `#res-nav-rail`, focus restoration to `menuBtnRef` on close, conditional `role="dialog" aria-modal="true" aria-label="Guide navigation"`, and `matchMedia('(min-width: 1024px)')` auto-close when `!focusMode`. |
| **P6-5** | **Low** | `WalkthroughView.tsx`, `VisionsPartyView.tsx`, `QuestsWorldView.tsx`, `ArmsGearView.tsx`, `TrophiesBackupView.tsx` | Compact `16×16px` checkbox `<label>` hit boxes fell below WCAG 2.2 SC 2.5.8 (`24×24px` target size minimum). | Added `-m-1.5 p-1.5` to all compact checkbox `<label>` wrappers (expanding interactive hit targets to `28×28px` / `32×32px` without altering visual alignment). |

---

---

## Pass 7 — GameFAQs Deepening Multi-Pass Review (`T2-05`, 2027-01-01)

Independent read-only review executed by `reviewer` (`ResonanceCodeReview`) across 5 lenses + `security-reviewer` (`ResonanceSecReview`):
- **Security Audit (`security-reviewer`):** **0 findings** across XSS/DOM sinks, regex safety, strict CSP, `full-bestiary-catalog` lazy chunk isolation, external links, and 155/155 `firestore.rules` parity.
- **Full-Stack / Factual / Voice / A11y / Perf Audit (`reviewer`):** Found **3 High, 5 Medium, and 4 Low** issues — **12 / 12 resolved** prior to final build & browser QA:
  1. Redacted Ch. 6 `[[SPOILER:Ally Duel|Lasswell]]` and Ch. 7 `[[SPOILER:Dark Knight|Umbra]]` boss entries in `fullBestiaryCatalog.ts` and added targeted guards in `scripts/audit-search.mjs`.
  2. Fixed `STOP_ENCOUNTER_AREAS` placement for Lv. 30 `Titan` (`wt-09`), `Leviathan` (`Lake Dorr` in `wt-08`), Airship-gated `Ifrit` (`wt-11`), and `Infernal Hollow` (`wt-15`).
  3. Updated `visionsPartyData.ts` (`vis-19-sephiroth`) to match the single `250,000` HP bar and `8% reported` Magicite Cryst drop.
  4. Restored `Brachium`'s 6 phases, collapsed 0-EXP duplicate `Second Form` rows on `Alpherg`/`Elnath`/`Nunki`, ordered `Nunki`/`Sol` phases chronologically, and replaced raw parser suffixes with clean labels (`Modus Infernus–Nemea`, `Phase 1–3`).
  5. Collapsed multi-stance boss rows in `getStopEncounterGroups` (cached via `Map`) and counted distinct `enemyId`s in `InlineAreaEnemiesDrawer`, gating table rendering on `open` so closed drawers mount zero hidden `<tr>` rows.
  6. Fixed `BestiaryFarmingView` deep-jump filter resets on empty queries, exact-name ranking (`Dragon`/`Bomb`/`Sol` rank #1), stale catalog filter reset on `"Search All 409 Enemies →"`, and spoiler-alias retention when toggling `Spoilers: Shown`.
  7. Completed full WAI-ARIA Tabs semantics (`id`, `aria-controls`, roving `tabIndex`, `ArrowLeft`/`ArrowRight`/`Home`/`End`, `role="tabpanel"` + `aria-labelledby`) and `role="status"`/`role="alert"` async announcements.
  8. Removed meta provenance wording from `walkthroughData.ts`, title-cased `Corpse Flower`/`Iron Bat`, tagged rare-only steals `(rare)`, added `min-w-[480px]` to inline enemy tables, added `WeakMap` pre-indexing to `searchDocuments`, and guarded `WalkthroughView.tsx` in `audit-search.mjs`.

## Verification Matrix

- **Typecheck (`npx tsc --noEmit`):** Verified clean (`0` errors).
- **Unit Tests (`npx vitest run`):** Verified all tests passing (including concurrent two-tab revision conflict & merge, strict `guideSlug` / stripped `extra` import validation, null-prototype `checked` maps, and Playstyle Mode trackable/cutoff filtering).
- **Missables & Extended `.tsx` Spoiler Audit (`node scripts/audit-missables.mjs`):** Verified `0` spoiler leaks across all `src/data/*.ts` and `src/components/**/*.tsx` files.
- **Full Clean Build, `npm run lint`, `npm run audit:all`, `npm audit --omit=dev`, and Real Browser QA:** Handed off to the main agent verification pass following remediation.
