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
    import('./trophiesPlatformsData'),
  ]).then(
    ([
      walkthroughMod,
      visionsMod,
      questsMod,
      armsMod,
      bestiaryMod,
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
          badge: 'Bestiary',
        });
      }

      for (const farm of bestiaryMod.FARMING_TARGETS) {
        docs.push({
          id: `search-farm-${farm.goal.toLowerCase()}-${farm.target.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`,
          title: `${farm.goal} Farm: ${farm.target}`,
          subtitle: `${farm.chapter} · ${farm.location}`,
          body: `${farm.yieldNote} ${farm.setup}`,
          view: 'bestiary',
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
    const title = formatSpoilerText(doc.title, spoilerSafe).toLowerCase();
    const subtitle = formatSpoilerText(doc.subtitle, spoilerSafe).toLowerCase();
    const body = formatSpoilerText(doc.body, spoilerSafe).toLowerCase();
    const badge = doc.badge.toLowerCase();

    const haystack = `${title} ${subtitle} ${badge} ${body}`;
    if (!terms.every((term) => haystack.includes(term))) continue;

    let score = 0;
    if (title.includes(cleaned)) score += 100;
    for (const term of terms) {
      if (title.includes(term)) score += 30;
      if (subtitle.includes(term) || badge.includes(term)) score += 12;
      if (body.includes(term)) score += 3;
    }

    scored.push({ doc, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 40).map((entry) => entry.doc);
}
