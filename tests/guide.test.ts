import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AUTH_HINT_KEY,
  DEFAULT_PREFERENCES,
  MAX_IMPORT_BYTES,
  MAX_NOTES_UTF8_BYTES,
  clampNotesToUtf8Bytes,
  createEmptyState,
  exportStateJson,
  parseImportJson,
  sanitizeCheckedMap,
  sanitizePreferences,
  sanitizeState,
  scopedStorageKey,
  utf8ByteLength,
} from '../src/lib/storage';
import { evaluateCloudWriteRevision } from '../src/lib/firebase';
import { diffGuideStates, mergeGuideStates, statesEquivalent } from '../src/lib/syncEngine';
import {
  computeCutoffGates,
  computeProgress,
  isTrackableInGuideMode,
  syncCompanionHubSummary,
} from '../src/lib/progressAndGate';
import {
  SPOILER_TOKEN_REGEX,
  formatSpoilerText,
  parseSpoilerTokens,
} from '../src/lib/spoilerText';
import { ALL_TRACKABLES } from '../src/data/trackables';
import { COMPANION_KEY, CUTOFF_GATES, STORAGE_KEY } from '../src/data/guideMeta';
import { WALKTHROUGH_STOPS } from '../src/data/walkthroughData';
import {
  FULL_BESTIARY_CATALOG,
  STEAL_DROP_INDEX,
  getStopEncounterGroups,
} from '../src/data/fullBestiaryCatalog';

const DEV_JARGON_RE =
  /\b(?:Firestore|localStorage|JSON|schema|schemaVersion|guideSlug|slug|payload|checksum|prototype-pollution|PONR|trackable|canonical|telemetry|parity|invariant|fallback|offline-first|GameFAQs|dossier|ledger|compendium|mitigation|traversal|provenance|BiS|QoL)\b/i;

describe('spoilerText', () => {
  it('parses mixed plain text and spoiler tokens with unique keys', () => {
    const input =
      'Reach [[SPOILER:Final Dungeon|Crystal Tower]] and fight [[SPOILER:Final Boss|Chaotic Darkness]]!';
    const segments = parseSpoilerTokens(input);
    expect(segments).toHaveLength(5);
    expect(segments[0]).toEqual({ type: 'text', value: 'Reach ' });
    expect(segments[1]).toEqual({
      type: 'spoiler',
      value: 'Final Dungeon',
      alias: 'Final Dungeon',
      secret: 'Crystal Tower',
      tokenKey: '0:Final Dungeon:Crystal Tower',
    });
    expect(segments[2]).toEqual({ type: 'text', value: ' and fight ' });
    expect(segments[3]).toEqual({
      type: 'spoiler',
      value: 'Final Boss',
      alias: 'Final Boss',
      secret: 'Chaotic Darkness',
      tokenKey: '1:Final Boss:Chaotic Darkness',
    });
    expect(segments[4]).toEqual({ type: 'text', value: '!' });
  });

  it('formats spoiler text safely when spoilerSafe is enabled and reveals when disabled', () => {
    const sample =
      'Recruit [[SPOILER:8th Hero | Archwitch Fina]] before [[SPOILER:Crater Superboss | Ultima Weapon]].';
    expect(SPOILER_TOKEN_REGEX.test(sample)).toBe(true);
    expect(formatSpoilerText(sample, true)).toBe('Recruit 8th Hero before Crater Superboss.');
    expect(formatSpoilerText(sample, false)).toBe('Recruit Archwitch Fina before Ultima Weapon.');
  });
});

describe('storage sanitization, caps, and backup round-trip', () => {
  it('exposes expected defaults and scoped storage keys', () => {
    expect(AUTH_HINT_KEY).toBe('ffResonanceGuide.authHint');
    expect(DEFAULT_PREFERENCES).toEqual({
      theme: 'dark',
      platformMode: 'ps5-steam-xbox',
      guideMode: 'platinum',
      spoilerSafe: true,
    });
    expect(scopedStorageKey(null)).toBe(STORAGE_KEY);
    expect(scopedStorageKey('user-42')).toBe(`${STORAGE_KEY}:uid:user-42`);
  });

  it('strips unknown IDs, non-true values, and prototype-pollution keys', () => {
    const hostile = JSON.parse(
      '{"__proto__":{"polluted":true},"constructor":true,"prototype":true,"wt-01-prologue":true,"vis-01-tronn":false,"unknown-id":true,"tr-40-my-name-is-ultima":true}',
    ) as unknown;

    const clean = sanitizeCheckedMap(hostile);
    expect(clean).toEqual({
      'wt-01-prologue': true,
      'tr-40-my-name-is-ultima': true,
    });
    expect(Object.getPrototypeOf(clean)).toBeNull();
    expect(Object.getPrototypeOf(createEmptyState().checked)).toBeNull();
    expect(Object.getPrototypeOf(sanitizeState({}).checked)).toBeNull();
    expect(Object.prototype.hasOwnProperty.call(clean, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(clean, 'constructor')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(clean, 'prototype')).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('sanitizes preferences and state defensively', () => {
    expect(
      sanitizePreferences({
        theme: 'neon',
        platformMode: 'gba',
        guideMode: 'speedrun',
        spoilerSafe: 'nope',
      }),
    ).toEqual(DEFAULT_PREFERENCES);

    const sanitized = sanitizeState({
      schemaVersion: 99,
      checked: { 'wt-01-prologue': true, bogus: true },
      preferences: {
        theme: 'light',
        platformMode: 'switch-complete',
        guideMode: 'true100',
        spoilerSafe: false,
      },
      notes: 'Buy Airship stock first',
      lastVisitedStopId: '../bad/path',
      updatedAt: -50,
    });

    expect(sanitized.schemaVersion).toBe(2);
    expect(sanitized.checked).toEqual({ 'wt-01-prologue': true });
    expect(sanitized.preferences).toEqual({
      theme: 'light',
      platformMode: 'switch-complete',
      guideMode: 'true100',
      spoilerSafe: false,
    });
    expect(sanitized.lastVisitedStopId).toBeUndefined();
    expect(sanitized.updatedAt).toBe(0);
  });

  it('clamps multibyte UTF-8 notes to 16 KiB without splitting surrogate pairs', () => {
    const fourByteEmojis = '💎'.repeat(5000); // 20,000 UTF-8 bytes
    const clampedEmoji = clampNotesToUtf8Bytes(fourByteEmojis);
    expect(utf8ByteLength(clampedEmoji)).toBeLessThanOrEqual(MAX_NOTES_UTF8_BYTES);
    expect(utf8ByteLength(clampedEmoji)).toBe(16384);
    const lastCode = clampedEmoji.charCodeAt(clampedEmoji.length - 1);
    expect(lastCode >= 0xd800 && lastCode <= 0xdbff).toBe(false);

    const oddOffset = 'a' + '💎'.repeat(5000);
    const clampedOdd = clampNotesToUtf8Bytes(oddOffset);
    expect(utf8ByteLength(clampedOdd)).toBeLessThanOrEqual(MAX_NOTES_UTF8_BYTES);
    expect(utf8ByteLength(clampedOdd)).toBe(16381);
    const lastOddCode = clampedOdd.charCodeAt(clampedOdd.length - 1);
    expect(lastOddCode >= 0xd800 && lastOddCode <= 0xdbff).toBe(false);

    const threeByteChars = '晶'.repeat(6000); // 18,000 UTF-8 bytes
    const clampedKanji = clampNotesToUtf8Bytes(threeByteChars);
    expect(utf8ByteLength(clampedKanji)).toBeLessThanOrEqual(MAX_NOTES_UTF8_BYTES);
  });

  it('rejects backups over 512 KiB and malformed inputs with plain 13+ English errors', () => {
    const oversized = 'x'.repeat(MAX_IMPORT_BYTES + 1);
    const overRes = parseImportJson(oversized);
    expect(overRes.ok).toBe(false);
    expect(overRes.error).toBeTruthy();
    expect(overRes.error).not.toMatch(DEV_JARGON_RE);

    const badCases = [
      '{not valid',
      '[]',
      JSON.stringify({ schemaVersion: 2, checked: {} }),
      JSON.stringify({ guideSlug: 123, schemaVersion: 2, checked: {} }),
      JSON.stringify({ guideSlug: 'ff-other', schemaVersion: 2, checked: {} }),
      JSON.stringify({ guideSlug: 'ff-resonance', schemaVersion: 1, checked: {} }),
      JSON.stringify({ guideSlug: 'ff-resonance', schemaVersion: 2, state: { schemaVersion: 2 } }),
    ];
    for (const raw of badCases) {
      const res = parseImportJson(raw);
      expect(res.ok).toBe(false);
      expect(res.error).toBeTruthy();
      expect(res.error).not.toMatch(DEV_JARGON_RE);
    }

    // Confirm untrusted extra fields are never surfaced on ImportResult
    const withExtra = JSON.stringify({
      guideSlug: 'ff-resonance',
      schemaVersion: 2,
      state: { schemaVersion: 2, checked: { 'wt-01-prologue': true } },
      extra: { __proto__: { polluted: true }, payload: 'untrusted' },
    });
    const parsedExtra = parseImportJson(withExtra);
    expect(parsedExtra.ok).toBe(true);
    expect('extra' in parsedExtra).toBe(false);
    expect(Object.getPrototypeOf(parsedExtra.state?.checked)).toBeNull();
  });

  it('round-trips exportStateJson -> parseImportJson cleanly', () => {
    const original = sanitizeState({
      schemaVersion: 2,
      checked: {
        'wt-01-prologue': true,
        'vis-05-cloud': true,
        'esp-01-siren': true,
        'arm-01-ragnarok': true,
      },
      preferences: {
        theme: 'light',
        platformMode: 'switch-complete',
        guideMode: 'true100',
        spoilerSafe: false,
      },
      notes: 'Grab 2 Burning Castle chests and Old Town chests.',
      lastVisitedStopId: 'wt-07-ch3a-olderion-old-town',
      updatedAt: 1760000000000,
    });

    const exported = exportStateJson(original);
    const imported = parseImportJson(exported);
    expect(imported.ok).toBe(true);
    expect(imported.state).toBeDefined();
    expect(imported.state?.checked).toEqual(original.checked);
    expect(imported.state?.preferences).toEqual(original.preferences);
    expect(imported.state?.notes).toBe(original.notes);
    expect(imported.state?.lastVisitedStopId).toBe(original.lastVisitedStopId);
  });
});

describe('syncEngine', () => {
  it('computes diffs, conflicts, merges, and equivalence accurately', () => {
    const base = createEmptyState();
    const local = sanitizeState({
      ...base,
      checked: { 'wt-01-prologue': true, 'vis-01-tronn': true },
      notes: 'Local farm route',
      lastVisitedStopId: 'wt-02-ch1a-grandshelt-mitra',
      updatedAt: 2000,
    });
    const cloud = sanitizeState({
      ...base,
      checked: { 'wt-01-prologue': true, 'esp-01-siren': true },
      notes: 'Cloud farm route',
      lastVisitedStopId: 'wt-04-ch1c-grandport-siren',
      updatedAt: 1000,
    });

    const diff = diffGuideStates(local, cloud);
    expect(diff.onlyLocalIds).toEqual(['vis-01-tronn']);
    expect(diff.onlyCloudIds).toEqual(['esp-01-siren']);
    expect(diff.hasConflict).toBe(true);
    expect(statesEquivalent(local, cloud)).toBe(false);

    const merged = mergeGuideStates(local, cloud);
    expect(merged.checked).toEqual({
      'wt-01-prologue': true,
      'vis-01-tronn': true,
      'esp-01-siren': true,
    });
    expect(merged.notes).toContain('Local farm route');
    expect(merged.notes).toContain('Cloud farm route');
    expect(merged.lastVisitedStopId).toBe('wt-02-ch1a-grandshelt-mitra');

    const copy = sanitizeState({ ...merged, updatedAt: merged.updatedAt + 9999 });
    expect(statesEquivalent(merged, copy)).toBe(true);
  });

  it('does not flag conflict when only one side adds items and notes do not collide', () => {
    const local = sanitizeState({
      ...createEmptyState(),
      checked: { 'wt-01-prologue': true, 'wt-02-ch1a-grandshelt-mitra': true },
      notes: 'New note',
      updatedAt: 500,
    });
    const cloud = sanitizeState({
      ...createEmptyState(),
      checked: { 'wt-01-prologue': true },
      notes: '',
      updatedAt: 400,
    });

    const diff = diffGuideStates(local, cloud);
    expect(diff.onlyLocalIds).toEqual(['wt-02-ch1a-grandshelt-mitra']);
    expect(diff.onlyCloudIds).toEqual([]);
    expect(diff.hasConflict).toBe(false);
  });

  it('detects concurrent two-tab cloud write revisions and merges both tabs without data loss', () => {
    const initialCloud = sanitizeState({
      ...createEmptyState(),
      checked: { 'wt-01-prologue': true },
      notes: 'Shared baseline',
      updatedAt: 1000,
    });

    // Both Tab A and Tab B hydrate at revision 1000
    const tabAExpectedRev = initialCloud.updatedAt;
    const tabBExpectedRev = initialCloud.updatedAt;

    // Tab A writes first while cloud is still at rev 1000 -> allowed
    expect(evaluateCloudWriteRevision(initialCloud, tabAExpectedRev)).toBe('write');
    const cloudAfterTabA = sanitizeState({
      ...initialCloud,
      checked: { 'wt-01-prologue': true, 'vis-05-cloud': true },
      notes: 'Tab A note',
      updatedAt: 2000,
    });

    // Tab B tries to write using stale rev 1000 -> conflict detected before clobbering Tab A
    expect(evaluateCloudWriteRevision(cloudAfterTabA, tabBExpectedRev)).toBe('conflict');

    // Concurrent creation from empty cloud (Tab B expected null, Tab A already created rev 2000) -> conflict
    expect(evaluateCloudWriteRevision(cloudAfterTabA, null)).toBe('conflict');

    // Empty cloud accepts initial write
    expect(evaluateCloudWriteRevision(null, null)).toBe('write');

    // Tab B merges its local edit with cloudAfterTabA, keeping both tabs' items cleanly
    const tabBLocal = sanitizeState({
      ...initialCloud,
      checked: { 'wt-01-prologue': true, 'esp-01-siren': true },
      notes: 'Tab B note',
      updatedAt: 2100,
    });
    const merged = mergeGuideStates(tabBLocal, cloudAfterTabA);
    expect(Object.getPrototypeOf(merged.checked)).toBeNull();
    expect(merged.checked).toEqual({
      'wt-01-prologue': true,
      'vis-05-cloud': true,
      'esp-01-siren': true,
    });
    expect(merged.notes).toContain('Tab B note');
    expect(merged.notes).toContain('Tab A note');

    // Explicit user conflict resolution with force: true is permitted
    expect(evaluateCloudWriteRevision(cloudAfterTabA, tabBExpectedRev, true)).toBe('write');
  });
});

describe('progressAndGate', () => {
  it('computes 6-category progress across all 155 trackables', () => {
    const empty = computeProgress({});
    expect(empty.total).toBe(155);
    expect(empty.done).toBe(0);
    expect(empty.percent).toBe(0);
    expect(empty.byCategory).toEqual({
      walkthrough: { done: 0, total: 20 },
      vision: { done: 0, total: 26 },
      esper: { done: 0, total: 9 },
      'boss-arm': { done: 0, total: 35 },
      collectible: { done: 0, total: 25 },
      trophy: { done: 0, total: 40 },
    });

    const allChecked: Record<string, boolean> = {};
    for (const item of ALL_TRACKABLES) allChecked[item.id] = true;
    const full = computeProgress(allChecked);
    expect(full.done).toBe(155);
    expect(full.percent).toBe(100);
  });

  it('tracks all 6 cutoff gates and writes companion hub summary shape', () => {
    const initialGates = computeCutoffGates({});
    expect(initialGates).toHaveLength(CUTOFF_GATES.length);
    expect(initialGates.every((g) => !g.cleared)).toBe(true);

    const partialGates = computeCutoffGates({
      'wt-02-ch1a-grandshelt-mitra': true,
      'col-airship-ch5': true,
    });
    expect(partialGates.find((g) => g.id === 'gate-ch1-burning-castle')?.cleared).toBe(true);
    expect(partialGates.find((g) => g.id === 'gate-ch5-airship-shop')?.cleared).toBe(true);
    expect(partialGates.find((g) => g.id === 'gate-ch3-old-town')?.cleared).toBe(false);

    const state = sanitizeState({
      ...createEmptyState({ guideMode: 'true100' }),
      checked: { 'wt-01-prologue': true, 'wt-02-ch1a-grandshelt-mitra': true },
      lastVisitedStopId: 'wt-02-ch1a-grandshelt-mitra',
      updatedAt: 1765000000000,
    });
    const summary = syncCompanionHubSummary(state);
    expect(COMPANION_KEY).toBe('ff-guides:companion:ff-resonance');
    expect(summary).toEqual({
      playstyle: 'true100',
      progressPercent: Math.round((2 / 155) * 100),
      doneCount: 2,
      totalCount: 155,
      lastVisitedStopId: 'wt-02-ch1a-grandshelt-mitra',
      updatedAt: 1765000000000,
    });
  });

  it('filters trackables and cutoff gates accurately across story, platinum, and true100 playstyles', () => {
    const storyStop = ALL_TRACKABLES.find((item) => item.id === 'wt-02-ch1a-grandshelt-mitra')!;
    const trophyItem = ALL_TRACKABLES.find((item) => item.id === 'arm-01-ragnarok')!;
    const airshipCh5 = ALL_TRACKABLES.find((item) => item.id === 'col-airship-ch5')!;
    const championStop = ALL_TRACKABLES.find((item) => item.id === 'wt-20-postgame-champion')!;

    expect(isTrackableInGuideMode(storyStop, 'story')).toBe(true);
    expect(isTrackableInGuideMode(trophyItem, 'story')).toBe(false);
    expect(isTrackableInGuideMode(airshipCh5, 'story')).toBe(false);
    expect(isTrackableInGuideMode(championStop, 'story')).toBe(false);

    expect(isTrackableInGuideMode(storyStop, 'platinum')).toBe(true);
    expect(isTrackableInGuideMode(trophyItem, 'platinum')).toBe(true);
    expect(isTrackableInGuideMode(airshipCh5, 'platinum')).toBe(false);
    expect(isTrackableInGuideMode(championStop, 'platinum')).toBe(false);

    expect(ALL_TRACKABLES.every((item) => isTrackableInGuideMode(item, 'true100'))).toBe(true);

    const storyGates = computeCutoffGates({}, 'story');
    const platinumGates = computeCutoffGates({}, 'platinum');
    const true100Gates = computeCutoffGates({}, 'true100');

    expect(storyGates.map((g) => g.id)).toEqual([
      'gate-ch1-burning-castle',
      'gate-ch3-old-town',
      'gate-ch8-final-portal',
    ]);
    expect(platinumGates.map((g) => g.id)).toEqual([
      'gate-ch1-burning-castle',
      'gate-ch3-old-town',
      'gate-ch8-final-portal',
    ]);
    expect(true100Gates).toHaveLength(6);
  });
});

describe('firestore.rules <-> trackables 1:1 parity', () => {
  it('matches all 155 IDs identically between firestore.rules hasOnly([...]) and ALL_TRACKABLES', () => {
    const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
    const rulesText = fs.readFileSync(rulesPath, 'utf8');

    const sizeCapMatch = rulesText.match(/checked\.size\(\)\s*<=\s*(\d+)/);
    expect(sizeCapMatch).not.toBeNull();
    expect(Number(sizeCapMatch?.[1])).toBe(155);

    const hasOnlyMatch = rulesText.match(/checked\.keys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
    expect(hasOnlyMatch).not.toBeNull();

    const rulesIds = [...(hasOnlyMatch?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
    const trackableIds = ALL_TRACKABLES.map((t) => t.id);

    expect(trackableIds).toHaveLength(155);
    expect(new Set(trackableIds).size).toBe(155);
    expect(rulesIds).toHaveLength(155);
    expect(new Set(rulesIds).size).toBe(155);
    expect([...rulesIds].sort()).toEqual([...trackableIds].sort());
  });
});

describe('fullBestiaryCatalog & STEAL_DROP_INDEX integrity', () => {
  it('contains all 409 unique placed enemies with zero ally/unplaced forms and accurate per-form loot locations', () => {
    expect(FULL_BESTIARY_CATALOG).toHaveLength(409);
    expect(new Set(FULL_BESTIARY_CATALOG.map((e) => e.id)).size).toBe(409);

    // Zero internal "(ally)" forms in Ignis/Alluvion and zero unplaced Lv. 50 Adamandelion
    const ignis = FULL_BESTIARY_CATALOG.find((e) => e.id === 'cat-ignis')!;
    const alluvion = FULL_BESTIARY_CATALOG.find((e) => e.id === 'cat-alluvion')!;
    const adamandelion = FULL_BESTIARY_CATALOG.find((e) => e.id === 'cat-adamandelion')!;
    expect(ignis.forms.some((f) => f.label.toLowerCase().includes('ally'))).toBe(false);
    expect(alluvion.forms.some((f) => f.label.toLowerCase().includes('ally'))).toBe(false);
    expect(adamandelion.forms.map((f) => f.lv)).toEqual([48]);

    // Brachium retains all 6 phases (Phase 1/2/3 at Lv. 50 & Lv. 75); Ultima Weapon retains all 4 Modus labels & resistances
    const brachium = FULL_BESTIARY_CATALOG.find((e) => e.id === 'cat-brachium')!;
    expect(brachium.forms).toHaveLength(6);
    expect(brachium.forms.map((f) => f.label)).toContain('Phase 2');

    const ultima = FULL_BESTIARY_CATALOG.find((e) => e.id === 'cat-ultima-weapon')!;
    expect(ultima.species).toBe('Machina');
    expect(ultima.forms.map((f) => f.label)).toEqual([
      'Modus Infernus',
      'Modus Keraunos',
      'Modus Cocytus',
      'Modus Nemea',
    ]);
    expect(ultima.resists).toContain('Water, Light (half)');

    // Ch. 6/7 spoiler bosses are redacted in Spoiler-Safe mode
    const lasswellBoss = FULL_BESTIARY_CATALOG.find((e) => e.id === 'cat-lasswell')!;
    const umbraBoss = FULL_BESTIARY_CATALOG.find((e) => e.id === 'cat-umbra')!;
    expect(formatSpoilerText(lasswellBoss.name, true)).toBe('Ally Duel');
    expect(formatSpoilerText(umbraBoss.name, true)).toBe('Dark Knight');

    // 129 unique steal/drop items with verified per-form categories & locations
    expect(STEAL_DROP_INDEX).toHaveLength(129);
    expect(new Set(STEAL_DROP_INDEX.map((x) => x.id)).size).toBe(129);

    const vitaCloak = STEAL_DROP_INDEX.find((x) => x.id === 'loot-vita-cloak')!;
    expect(vitaCloak.sources).toHaveLength(1);
    expect(vitaCloak.sources[0].enemyLevel).toBe('Lv. 28');
    expect(vitaCloak.sources[0].locations).toEqual(['Zoldaad Dungeon', 'Zoldaad Castle']);

    const chefsKnife = STEAL_DROP_INDEX.find((x) => x.id === 'loot-chef-s-knife')!;
    expect(chefsKnife.category).toBe('Scrolls & Battle Tools');
    expect(chefsKnife.sources.some((s) => s.locations.includes('Battlefield (Prologue)'))).toBe(false);

    const smokeBomb = STEAL_DROP_INDEX.find((x) => x.id === 'loot-smoke-bomb')!;
    expect(smokeBomb.category).toBe('Scrolls & Battle Tools');

    const carmineArmor = STEAL_DROP_INDEX.find((x) => x.id === 'loot-carmine-armor')!;
    expect(carmineArmor.sources.every((s) => !s.locations.includes('Colosseum'))).toBe(true);
  });

  it('maps every one of the 20 walkthrough stops to non-empty inline area enemy groups without spoiler leaks', () => {
    for (const stop of WALKTHROUGH_STOPS) {
      const groups = getStopEncounterGroups(stop.id);
      expect(groups.length, `Missing enemy groups for ${stop.id}`).toBeGreaterThan(0);
      expect(groups.some((g) => g.enemies.length > 0)).toBe(true);
    }

    // Prologue stop should never expose Ch. 5 Battlefield enemies or Archwitch Fina
    const prologueEnemies = getStopEncounterGroups('wt-01-prologue').flatMap((g) => g.enemies);
    expect(prologueEnemies.some((e) => e.enemyId === 'cat-a-type-magitek-armor-plus')).toBe(false);
    expect(prologueEnemies.some((e) => e.enemyId === 'cat-archwitch-fina')).toBe(false);

    // Ch. 4A includes Lv. 30 Titan and excludes Airship-only Lv. 33 Ifrit; Ch. 5A includes Ifrit & collapses Sephiroth to 1 row
    const ch4aEnemies = getStopEncounterGroups('wt-09-ch4a-zoldaad-factory').flatMap((g) => g.enemies);
    expect(ch4aEnemies.some((e) => e.enemyId === 'cat-titan')).toBe(true);
    expect(ch4aEnemies.some((e) => e.enemyId === 'cat-ifrit')).toBe(false);

    const ch5aEnemies = getStopEncounterGroups('wt-11-ch5a-airship-mysidia').flatMap((g) => g.enemies);
    expect(ch5aEnemies.some((e) => e.enemyId === 'cat-ifrit')).toBe(true);
    expect(ch5aEnemies.filter((e) => e.enemyId === 'cat-sephiroth')).toHaveLength(1);

    // Ch. 3B pairs Leviathan with Orbs of Light at Lake Dorr (not prematurely in Ch. 3A)
    const ch3aEnemies = getStopEncounterGroups('wt-07-ch3a-olderion-old-town').flatMap((g) => g.enemies);
    const ch3bEnemies = getStopEncounterGroups('wt-08-ch3b-dorr-water-shrine').flatMap((g) => g.enemies);
    expect(ch3aEnemies.some((e) => e.enemyId === 'cat-leviathan')).toBe(false);
    expect(ch3bEnemies.some((e) => e.enemyId === 'cat-leviathan')).toBe(true);

    // Ch. 4B Zoldaad Dungeon/Castle stop includes Lv. 28 Gargoyle
    const ch4bEnemies = getStopEncounterGroups('wt-10-ch4b-castle-enterprise').flatMap(
      (g) => g.enemies,
    );
    expect(ch4bEnemies.some((e) => e.enemyId === 'cat-gargoyle' && e.lv === 28)).toBe(true);

    // Ch. 7A includes Infernal Hollow (Ashasaur)
    const ch7aEnemies = getStopEncounterGroups('wt-15-ch7a-pharm-sian-rematches').flatMap((g) => g.enemies);
    expect(ch7aEnemies.some((e) => e.enemyId === 'cat-ashasaur')).toBe(true);
  });

  it('keeps zero developer jargon across fullBestiaryCatalog visible strings', () => {
    const visible = [
      ...FULL_BESTIARY_CATALOG.flatMap((e) => [
        formatSpoilerText(e.name, true),
        e.weaknesses,
        e.resists,
        ...e.locations.map((l) => formatSpoilerText(l, true)),
        ...e.forms.map((f) => f.note ?? ''),
      ]),
      ...STEAL_DROP_INDEX.map((x) => x.item),
    ].join('\n');
    expect(DEV_JARGON_RE.test(visible)).toBe(false);
  });
});
