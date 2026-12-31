# Final Fantasy Resonance — 100% Completionist Guide Specification (`docs/SPEC.md`)

**Repository:** `Appl3Tree/FF-Resonance-Guide`  
**`VITE_GUIDE_SLUG`:** `ff-resonance`  
**Target Title:** *Final Fantasy Resonance* (Square Enix / Lancarse Ltd., launched October 22, 2026)  
**Supported Platforms:** PlayStation 5, Nintendo Switch, Nintendo Switch 2, Xbox Series X|S (Xbox Play Anywhere / Windows), PC (Steam App `3259780`)  
**Guide Title:** *Final Fantasy Resonance — Crystal Resonance Atlas*

---

## 1. Bespoke Visual Identity & Calmness Contract

- **Authentic HD-2D ("Cinematic Pixel") Atmosphere:**
  - *Dark Theme (Default — Lapis Starlight):* Deep sapphire-night canvas (`#09101d`), calm slate-indigo reading surfaces (`#0f192b`), single `1px` crystal-blue hairline borders (`#1f304d`), luminous Resonance azure accent (`#4ec5ff`), warm Stagger-gauge gold accent (`#e8b85b`), semantic crimson (`#ef6b73`) reserved strictly for permanent missables and cutoff gates, emerald (`#47cf95`) for completion.
  - *Light Theme (Grandshelt Daylight Diorama):* Soft sunlit alabaster canvas (`#f6f8fc`), crisp porcelain cards (`#ffffff`), cool slate-blue borders (`#d7e0ef`), deep sapphire accent (`#135ea8`), antique gold accent (`#9c6d14`).
- **3-Surface Calmness Discipline:** Zero repeating background line/dot grids, zero neon multi-corner radial washes behind text, zero rainbow badge walls, minimum `11px` labels and `14px` body prose.
- **Navigation Architecture:** Slim top header bar (brand crest, global `Ctrl/Cmd+K` search button, Spoiler-Safe toggle, Focus Mode toggle, Theme toggle, Cloud Sync button) paired with a persistent **left-docked Crystal Navigation Rail** on desktop (`248px`, mobile drawer below `1024px`) holding the 6 primary views, live overall progress ring, playstyle badge, and quick jump to the player's last-visited walkthrough stop.
- **Typography:** Self-hosted `@fontsource/cinzel` (display & chapter titles), `@fontsource/inter` (13+ plain-English body), `@fontsource/jetbrains-mono` (stats, levels, Gil, trophy counters).

---

## 2. Player-Voice, Spoiler-Safety & Earned-Jargon Rules

1. **Spoiler-Safe Mode ON by default:** Plot twists, late-joining heroes (`Jake`, `Sakura`, `Archwitch Fina / Dark Fina`), Chapter 7–8 bosses (`Umbra` identity, `Crystal Tower`, `Sol`, `Chaotic Darkness`, `The Keen of Fury`), and endgame superboss names (`Sephiroth`, `Ultima Weapon`, `Shinryu`, `Omega`) use inline `[[SPOILER:Safe Alias|Real Name]]` tokens with both a global toggle and per-token click-to-reveal. Cutoff warnings and concrete item instructions are NEVER hidden.
2. **Earned-Jargon Chapter Gates:** Walkthrough stops never name systems before the game introduces them:
   - Prologue & Ch. 1 Start: Timeline, Weaknesses, Stagger, Limit Bursts.
   - Ch. 1 (Mitra): Visions, Mastery Rank (MR), MRP, AP, Bonus Phase, Sweeping Stagger, Resonance Wheel, Magicite Awakening.
   - Ch. 1 (Kol / Royal Capital / Siren's Tower): Chocobos, Tablet Shards & Oblivion Palace, Sanctums of Light, Cave Masters, Magic Pots, Esper Summoning.
   - Ch. 2: Save Point Teleport, Lid's Mechabo & Verun's upgrades.
   - Ch. 3: Nichol's Formations, Olderion Jump Rope.
   - Ch. 4: Jake's Luck/Coin Toss, Grandshelt Colosseum, Lv. 2 Limit Bursts (200% gauge).
   - Ch. 5: Airship *Enterprise*, Rotating Airship Shop, Mysidia Radar, Chamber of Arms (Twelve Legendary Arms), Magicite Crysts (3★), Vision & Character Sub Quests, Mog Tag.
   - Ch. 6: Aileen's Adamantite Forge, Magi-tenna Radar Upgrade, Roaming Merchant Ships.
   - Ch. 7: Resonance Stone Radar Upgrade, Bahamut Esper.
   - Ch. 8: All-Out Battle & Last Resonance, Final Portal Point of No Return.
   - Postgame (Clear Save): Dragon's Maw / Cactuar Island, Ultima Weapon, Lv. 75 `+` Ultimate Trials, Colosseum Champion League.
3. **13+ Plain Player Voice:** Zero developer/cloud/meta terms (`Firestore`, `localStorage`, `JSON`, `schema`, `slug`, `PONR`, `dossier`, `ledger`, `telemetry`, `canonical`, `datamined`, `GameFAQs`, `BiS`, `QoL`) anywhere in player-facing UI or data strings. Must pass `audit-player-voice.mjs --check` with `0` candidates.

---

## 3. Core Completionist Features & Data Architecture

- **6 Views:**
  1. `walkthrough` — 20 chronological stops (Prologue → Ch. 1–8 → Postgame Platinum & True 100%) with **zero-redirect inline collapsible panels** for every Boss Guide, Shop Stock, Permanent Stat-Boost Dialogue Choice, Cutoff Checklist (`Before You Leave / Safe to Advance?`), and First-Time Mechanic Intro. Includes Playstyle Modes (`Story / Casual`, `Platinum / Achievements`, `True 100%`) and Side-by-Side Focus Mode with Screen Wake Lock.
  2. `visions-party` — All 8 Heroes, all 26 checkable Visions (with Awakening & MR9 Spirit details), all 9 checkable Espers, Verun's Mechabo chain, and inline SVG `CombatAndResonanceLoopSvg`.
  3. `quests-world` — All 33 Sub Quests (filterable), all 15 checkable Cave Masters, 99 Tablet Shards / Oblivion Palace vault ladder, 13 Mysidia Radar treasures, 5 Merchant Ships, 12 Magic Pots, Jump Rope & Mog Tag minigames, and inline SVG `LapisProgressionAndCutoffsSvg`.
  4. `arms-gear` — All 12 checkable Legendary Arms (Lv. 50 & Lv. 75 `+` trials), all 8 checkable Adamantite locations & Aileen's 8 forged weapons, Ultimate Armor/Accessories, full Town/Colosseum/Airship Shop directory (flagging the 29 Airship-exclusive Ch. 5–7 missables), and inline SVG `EndgameArmsAndAdamantiteSvg`.
  5. `bestiary` — Searchable/filterable Boss & Rare-Enemy Reference with bidirectional Drop/Steal links + Chapter-by-Chapter EXP / Gil / MRP & 400-Resonance farming guide.
  6. `trophies` — All 40 checkable Trophies / Achievements (PS5 / Xbox `40/1,000G` / Steam / Switch 0), v1.0.2.0 Dec 10, 2026 patch notes, Platform/Edition matrix, Personal Scratchpad, and Backup File Save/Load.
- **155 Canonical Trackables** across 6 categories (`walkthrough`, `vision`, `esper`, `boss-arm`, `collectible`, `trophy`), strictly mirrored in `firestore.rules` and `src/lib/storage.ts`.
- **Cloud Sync & Security:** Dynamic-import Firebase SDK (`0 B` cold load), password-manager-safe portaled `role="dialog"` Auth Modal, race-safe debounced sync, side-by-side Sync Conflict Modal (`Keep Local`, `Keep Cloud`, `Merge`), validated 512 KB JSON backup import/export with prototype-pollution guard, strict 10-directive parsed CSP (`style-src 'self'`, `font-src 'self'`), SHA-pinned GitHub Actions workflow, `dist/404.html` SPA fallback.
