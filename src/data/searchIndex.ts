import { formatSpoilerText } from '../lib/spoilerText';
import type { SearchDocument } from '../types/guide';

let cachedDocumentsPromise: Promise<SearchDocument[]> | null = null;

export async function loadSearchDocuments(): Promise<SearchDocument[]> {
  if (cachedDocumentsPromise) return cachedDocumentsPromise;

  cachedDocumentsPromise = Promise.all([
    import('./walkthroughData'),
    import('./visionsPartyData'),
    import('./questsWorldData'),
    import('./armsGearData'),
    import('./bestiaryFarmingData'),
    import('./fullBestiaryCatalog'),
    import('./trophiesPlatformsData'),
  ]).then(
    ([
      walkthroughMod,
      visionsMod,
      questsMod,
      armsMod,
      bestiaryMod,
      catalogMod,
      trophiesMod,
    ]) => {
      const docs: SearchDocument[] = [];

      for (const stop of walkthroughMod.WALKTHROUGH_STOPS) {
        const bossNames = stop.inlineBosses.map((b) => b.name).join(' · ');
        const mechanicNames = (stop.newMechanics ?? []).map((m) => m.title).join(' · ');
        docs.push({
          id: `search-${stop.id}`,
          title: stop.title,
          subtitle: `${stop.chapter} · ${stop.region} · Rec. ${stop.recommendedLevel}`,
          body: [
            stop.cutoffTitle ?? '',
            stop.cutoffDetail ?? '',
            mechanicNames,
            bossNames,
            ...stop.objectives,
            ...stop.tips,
          ]
            .filter(Boolean)
            .join(' '),
          view: 'walkthrough',
          stopId: stop.id,
          badge: stop.hasPermanentCutoff ? 'Cutoff Stop' : stop.chapter,
        });
      }

      for (const hero of visionsMod.HEROES) {
        docs.push({
          id: `search-${hero.id}`,
          title: hero.name,
          subtitle: `${hero.role} · ${hero.weaponType} · ${hero.joinChapter}`,
          body: `${hero.elementFocus} ${hero.limitBursts} ${hero.uniqueMechanics} ${hero.statChoiceTip} ${hero.substoryTitle} ${hero.substoryReward}`,
          view: 'visions-party',
          badge: 'Hero',
        });
      }

      for (const vision of visionsMod.VISIONS) {
        docs.push({
          id: `search-${vision.id}`,
          title: `${vision.name} (${vision.origin})`,
          subtitle: `Vision · ${vision.role} · ${vision.unlockChapter}`,
          body: `${vision.method} ${vision.location} ${vision.kitHighlights} ${vision.resonanceName} ${vision.resonanceEffect} ${vision.spiritNote}`,
          view: 'visions-party',
          badge: 'Vision',
        });
      }

      for (const esper of visionsMod.ESPERS) {
        docs.push({
          id: `search-${esper.id}`,
          title: esper.name,
          subtitle: `Esper · ${esper.unlockChapter} · ${esper.trialLevel}`,
          body: `${esper.location} ${esper.weakness} ${esper.roleNote}`,
          view: 'visions-party',
          badge: 'Esper',
        });
      }

      for (const quest of questsMod.SUB_QUESTS) {
        docs.push({
          id: `search-${quest.id}`,
          title: quest.name,
          subtitle: `Sub Quest #${quest.number} · ${quest.chapter} · ${quest.giver}`,
          body: `${quest.objective} ${quest.rewards}`,
          view: 'quests-world',
          badge: 'Sub Quest',
        });
      }

      for (const cm of questsMod.CAVE_MASTERS) {
        docs.push({
          id: `search-${cm.id}`,
          title: cm.name,
          subtitle: `Cave Master · Lv. ${cm.level} · ${cm.region}`,
          body: `HP ${cm.hp} Weak: ${cm.weakness} ${cm.resists ?? ''} Drop: ${cm.drop} Reward: ${cm.reward}`,
          view: 'quests-world',
          badge: 'Cave Master',
        });
      }

      for (const radar of questsMod.RADAR_TREASURES) {
        docs.push({
          id: `search-radar-${radar.number}`,
          title: `Mysidia Radar #${radar.number}: ${radar.reward}`,
          subtitle: radar.tier,
          body: radar.location,
          view: 'quests-world',
          badge: 'Radar',
        });
      }

      for (const ship of questsMod.MERCHANT_SHIPS) {
        docs.push({
          id: `search-${ship.id}`,
          title: `Merchant Ship #${ship.number}: ${ship.item}`,
          subtitle: `${ship.chapter} · ${ship.price}`,
          body: ship.route,
          view: 'quests-world',
          badge: 'Merchant Ship',
        });
      }

      for (const arm of armsMod.LEGENDARY_ARMS) {
        docs.push({
          id: `search-${arm.id}`,
          title: `${arm.restoredForm.split(' (')[0]} (${arm.ancientItem})`,
          subtitle: `Legendary Arm · ${arm.hero} · Guardian: ${arm.guardian}`,
          body: `${arm.ancientSource} ${arm.restoredForm} ${arm.ultimatePlusForm}`,
          view: 'arms-gear',
          badge: 'Legendary Arm',
        });
      }

      for (const adam of armsMod.ADAMANTITE_SOURCES) {
        docs.push({
          id: `search-${adam.id}`,
          title: `Adamantite #${adam.number} → ${adam.forgedWeapon}`,
          subtitle: `${adam.chapter} · ${adam.hero}`,
          body: `${adam.source} ${adam.weaponStats}`,
          view: 'arms-gear',
          badge: 'Adamantite',
        });
      }

      for (const batch of armsMod.AIRSHIP_MISSABLE_BATCHES) {
        docs.push({
          id: `search-${batch.trackableId}`,
          title: `Airship Rotating Shop — ${batch.chapter}`,
          subtitle: `${batch.exclusiveCount} exclusive pieces · ${batch.totalGil}`,
          body: `${batch.cutoff} ${batch.items.map((item) => item.name).join(', ')}`,
          view: 'arms-gear',
          badge: 'Missable Shop',
        });
      }

      for (const gear of armsMod.ULTIMATE_ARMOR_ACCESSORIES) {
        docs.push({
          id: `search-gear-${gear.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          title: gear.name,
          subtitle: `${gear.slot} · ${gear.source}`,
          body: gear.effect,
          view: 'arms-gear',
          badge: gear.slot,
        });
      }

      for (const foe of bestiaryMod.BESTIARY_ENTRIES) {
        docs.push({
          id: `search-${foe.id}`,
          title: foe.name,
          subtitle: `${foe.level} · ${foe.chapter} · ${foe.location}`,
          body: `Weak: ${foe.weaknesses} Resists: ${foe.resists} ${foe.dropsAndSteals} ${foe.tactics}`,
          view: 'bestiary',
          query: foe.name,
          bestiaryTab: 'curated',
          badge: 'Boss Guide',
        });
      }

      for (const entry of catalogMod.FULL_BESTIARY_CATALOG) {
        const lootSummary = entry.forms
          .flatMap((f) => [f.drop !== 'None' ? f.drop : '', f.steal !== 'None' ? f.steal : ''])
          .filter(Boolean)
          .join(' ');
        docs.push({
          id: `search-${entry.id}`,
          title: entry.name,
          subtitle: `${entry.levelDisplay} · ${entry.species} · ${entry.locations.join(', ')}`,
          body: `HP ${entry.hpDisplay} Weak: ${entry.weaknesses} Resists: ${entry.resists} ${lootSummary}`,
          view: 'bestiary',
          query: entry.name,
          bestiaryTab: 'catalog',
          badge: entry.kind === 'boss' ? 'Bestiary Boss' : 'Bestiary Enemy',
        });
      }

      for (const loot of catalogMod.STEAL_DROP_INDEX) {
        const sourceText = loot.sources
          .map((s) => `${s.enemyName} (${s.method} ${s.rateNote}, ${s.locations.join(', ')})`)
          .join(' ');
        docs.push({
          id: `search-${loot.id}`,
          title: loot.item,
          subtitle: `${loot.category} · ${loot.sources.length} enemy source${loot.sources.length === 1 ? '' : 's'}`,
          body: sourceText,
          view: 'bestiary',
          query: loot.item,
          bestiaryTab: 'loot',
          badge: 'Steal / Drop',
        });
      }

      for (const farm of bestiaryMod.FARMING_TARGETS) {
        docs.push({
          id: `search-farm-${farm.goal.toLowerCase()}-${farm.target.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`,
          title: `${farm.goal} Farm: ${farm.target}`,
          subtitle: `${farm.chapter} · ${farm.location}`,
          body: `${farm.yieldNote} ${farm.setup}`,
          view: 'bestiary',
          bestiaryTab: 'curated',
          badge: `${farm.goal} Farm`,
        });
      }

      for (const trophy of trophiesMod.TROPHIES) {
        docs.push({
          id: `search-${trophy.id}`,
          title: trophy.title,
          subtitle: `${trophy.tier} (${trophy.xboxG}G) · ${trophy.earliestChapter}`,
          body: `${trophy.description} ${trophy.guideTip}`,
          view: 'trophies',
          badge: trophy.tier,
        });
      }

      return docs;
    },
  ).catch((err) => {
    cachedDocumentsPromise = null;
    throw err;
  });

  return cachedDocumentsPromise;
}

interface IndexedSearchStrings {
  safe: { title: string; subtitle: string; body: string; badge: string; haystack: string };
  revealed: { title: string; subtitle: string; body: string; badge: string; haystack: string };
}

const searchStringCache = new WeakMap<SearchDocument, IndexedSearchStrings>();

function getIndexedStrings(doc: SearchDocument): IndexedSearchStrings {
  const existing = searchStringCache.get(doc);
  if (existing) return existing;

  const badge = doc.badge.toLowerCase();
  const safeTitle = formatSpoilerText(doc.title, true).toLowerCase();
  const safeSubtitle = formatSpoilerText(doc.subtitle, true).toLowerCase();
  const safeBody = formatSpoilerText(doc.body, true).toLowerCase();

  const revTitle = formatSpoilerText(doc.title, false).toLowerCase();
  const revSubtitle = formatSpoilerText(doc.subtitle, false).toLowerCase();
  const revBody = formatSpoilerText(doc.body, false).toLowerCase();

  const entry: IndexedSearchStrings = {
    safe: {
      title: safeTitle,
      subtitle: safeSubtitle,
      body: safeBody,
      badge,
      haystack: `${safeTitle} ${safeSubtitle} ${badge} ${safeBody}`,
    },
    revealed: {
      title: revTitle,
      subtitle: revSubtitle,
      body: revBody,
      badge,
      haystack: `${revTitle} ${revSubtitle} ${badge} ${revBody}`,
    },
  };
  searchStringCache.set(doc, entry);
  return entry;
}

export function searchDocuments(
  docs: SearchDocument[],
  query: string,
  spoilerSafe: boolean,
): SearchDocument[] {
  const cleaned = query.trim().toLowerCase();
  if (!cleaned) return [];

  const terms = cleaned.split(/\s+/).filter(Boolean);
  const scored: { doc: SearchDocument; score: number }[] = [];

  for (const doc of docs) {
    const idx = spoilerSafe ? getIndexedStrings(doc).safe : getIndexedStrings(doc).revealed;
    if (!terms.every((term) => idx.haystack.includes(term))) continue;

    let score = 0;
    if (idx.title === cleaned) score += 200;
    else if (idx.title.startsWith(cleaned)) score += 140;
    else if (idx.title.includes(cleaned)) score += 100;
    for (const term of terms) {
      if (idx.title.includes(term)) score += 30;
      if (idx.subtitle.includes(term) || idx.badge.includes(term)) score += 12;
      if (idx.body.includes(term)) score += 3;
    }

    scored.push({ doc, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 40).map((entry) => entry.doc);
}
