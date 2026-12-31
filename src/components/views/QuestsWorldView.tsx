import { useMemo, useState } from 'react';
import type { RadarTreasureEntry, SubQuestEntry } from '../../types/guide';
import {
  CAVE_MASTERS,
  JUMP_ROPE_ROUNDS,
  MAGIC_POTS,
  MERCHANT_SHIPS,
  OBLIVION_MILESTONES,
  RADAR_TREASURES,
  SUB_QUESTS,
} from '../../data/questsWorldData';
import { formatSpoilerText } from '../../lib/spoilerText';
import { LapisProgressionAndCutoffsSvg } from '../svg/LapisProgressionAndCutoffsSvg';
import { SpoilerText } from '../ui/SpoilerText';

export interface QuestsWorldViewProps {
  checked: Record<string, boolean>;
  onToggle: (id: string) => void;
  spoilerSafe: boolean;
}

type QuestCategoryFilter = 'all' | SubQuestEntry['category'];

const QUEST_CATEGORY_TABS: { id: QuestCategoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'party', label: 'Party Substories' },
  { id: 'vision', label: 'Vision Quests' },
  { id: 'mechabo', label: 'Mechabo' },
  { id: 'esper', label: 'Espers' },
  { id: 'minigame', label: 'Minigames' },
  { id: 'side', label: 'Side Quests' },
];

const QUEST_CATEGORY_LABELS: Record<SubQuestEntry['category'], string> = {
  party: 'Party Substory',
  vision: 'Vision Quest',
  mechabo: 'Mechabo',
  esper: 'Esper',
  minigame: 'Minigame',
  side: 'Side Quest',
};

function getQuestTrackBadge(trackableId: string): string {
  if (trackableId.startsWith('sub-')) return 'Tracks Substory';
  if (trackableId.startsWith('vis-')) return 'Tracks Vision';
  if (trackableId.startsWith('esp-')) return 'Tracks Esper';
  if (trackableId.startsWith('tr-')) return 'Tracks Trophy';
  return 'Tracks Minigame';
}

const RADAR_TIER_GROUPS: {
  tier: RadarTreasureEntry['tier'];
  trackableId: string;
  label: string;
  unlockNote: string;
}[] = [
  {
    tier: 'Magi-tenna (Ch. 6)',
    trackableId: 'col-radar-tier1',
    label: 'Tier 1: Magi-tenna (#1–#5)',
    unlockNote: 'Grab the Magi-tenna behind Gaberada Inn and hand it to Lid on Enterprise.',
  },
  {
    tier: 'Resonance Stone (Ch. 7)',
    trackableId: 'col-radar-tier2',
    label: 'Tier 2: Resonance Stone (#6–#9)',
    unlockNote: 'Loot the Resonance Stone chest on Mt. Reizan and deliver it to Lid.',
  },
  {
    tier: 'High-Power Generator (Ch. 8)',
    trackableId: 'col-radar-tier3',
    label: 'Tier 3: High-Power Generator (#10–#13 · Mastery Pendant)',
    unlockNote: 'Buy the High-Power Generator from Merchant Ship #5 (60,000 Gil) after clearing Radar #9.',
  },
];

export function QuestsWorldView({
  checked,
  onToggle,
  spoilerSafe,
}: QuestsWorldViewProps) {
  const [questCategory, setQuestCategory] = useState<QuestCategoryFilter>('all');

  const filteredQuests = useMemo(
    () =>
      questCategory === 'all'
        ? SUB_QUESTS
        : SUB_QUESTS.filter((quest) => quest.category === questCategory),
    [questCategory],
  );

  const caveMastersDone = useMemo(
    () => CAVE_MASTERS.filter((cm) => Boolean(checked[cm.trackableId])).length,
    [checked],
  );

  const shipsDone = useMemo(
    () => MERCHANT_SHIPS.filter((ship) => Boolean(checked[ship.trackableId])).length,
    [checked],
  );

  const oblivionDone = useMemo(
    () =>
      OBLIVION_MILESTONES.filter((m) => m.trackableId && Boolean(checked[m.trackableId])).length,
    [checked],
  );

  const radarTiersDone = useMemo(
    () => RADAR_TIER_GROUPS.filter((group) => Boolean(checked[group.trackableId])).length,
    [checked],
  );

  return (
    <div className="space-y-8">
      {/* Lapis Progression & Cutoffs Schematic */}
      <section className="res-card p-4 sm:p-5 space-y-2.5" aria-labelledby="res-lapis-map-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="res-lapis-map-heading"
            className="font-display text-base font-bold text-[var(--ink-primary)]"
          >
            Lapis World Progression &amp; Cutoffs
          </h2>
          <span className="res-badge res-badge-crimson">Cutoff Map</span>
        </div>
        <div className="res-svg-scroll">
          <LapisProgressionAndCutoffsSvg />
        </div>
        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
          All 33 Sub Quests, 15 Cave Masters, 99 Tablet Shards, 13 Radar Treasures, and 5 Merchant
          Ships stay open through Postgame. Only the Ch. 1/3 chests and Ch. 5–7 Airship shop stocks
          close permanently.
        </p>
      </section>

      {/* 33 Sub Quests */}
      <section className="space-y-4" aria-labelledby="res-subquests-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="res-subquests-heading"
              className="font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              Sub Quests (33 Total)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Includes all 8 Party Substories, 7 Vision Quests, Verun’s Mechabo line, Odin’s Esper
              quest, Mog Tag, and world side quests.
            </p>
          </div>
          <span className="font-mono text-xs text-[var(--ink-muted)]">
            Showing {filteredQuests.length} of {SUB_QUESTS.length}
          </span>
        </div>

        <div
          className="res-card p-3 flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter Sub Quests by category"
        >
          {QUEST_CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={questCategory === tab.id}
              onClick={() => setQuestCategory(tab.id)}
              className={`res-btn min-h-8 px-2.5 py-1 ${
                questCategory === tab.id ? 'res-btn-active' : 'res-btn-ghost'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {filteredQuests.map((quest) => {
            const isCheckable = Boolean(quest.trackableId);
            const isDone = quest.trackableId ? Boolean(checked[quest.trackableId]) : false;
            return (
              <article key={quest.id} className="res-card p-4 space-y-2">
                <div className="flex items-start gap-2.5">
                  {quest.trackableId && (
                    <label className="-m-1.5 p-1.5 mt-0 flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={() => onToggle(quest.trackableId!)}
                        aria-label={`Mark Sub Quest ${formatSpoilerText(quest.name, spoilerSafe)} complete`}
                        className="h-4 w-4 rounded accent-[var(--accent-azure)] cursor-pointer"
                      />
                    </label>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <h3
                        className={`text-sm font-bold ${
                          isCheckable && isDone
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        <span className="font-mono text-xs text-[var(--accent-azure)] mr-1.5">
                          #{quest.number}
                        </span>
                        <SpoilerText text={quest.name} spoilerSafe={spoilerSafe} />
                      </h3>
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="res-badge res-badge-azure">
                          {QUEST_CATEGORY_LABELS[quest.category]}
                        </span>
                        {quest.trackableId && (
                          <span className="res-badge text-[var(--ink-muted)]">
                            {getQuestTrackBadge(quest.trackableId)}
                          </span>
                        )}
                        <span className="res-badge">{quest.chapter}</span>
                      </div>
                    </div>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Giver: <SpoilerText text={quest.giver} spoilerSafe={spoilerSafe} />
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                  <SpoilerText text={quest.objective} spoilerSafe={spoilerSafe} />
                </p>
                <p className="text-xs text-[var(--ink-secondary)]">
                  <strong className="text-[var(--accent-gold)]">Rewards: </strong>
                  <SpoilerText text={quest.rewards} spoilerSafe={spoilerSafe} />
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* 15 Checkable Cave Masters */}
      <section className="space-y-4" aria-labelledby="res-cavemasters-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="res-cavemasters-heading"
              className="font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              Cave Masters (15 Total)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Clearing all 15 awards Magicite Shards, Magicite, Magicite Crysts, and the Gold
              trophy <em>The Harder They Fall</em>.
            </p>
          </div>
          <span className="res-badge res-badge-emerald font-mono">
            Defeated {caveMastersDone} / {CAVE_MASTERS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {CAVE_MASTERS.map((cm) => {
            const isDone = Boolean(checked[cm.trackableId]);
            return (
              <article key={cm.id} className="res-card p-4 space-y-2">
                <div className="flex items-start gap-2.5">
                  <label className="-m-1.5 p-1.5 mt-0 flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => onToggle(cm.trackableId)}
                      aria-label={`Mark Cave Master ${cm.name} defeated`}
                      className="h-4 w-4 rounded accent-[var(--accent-azure)] cursor-pointer"
                    />
                  </label>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <h3
                        className={`text-sm font-bold ${
                          isDone
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        {cm.name}
                      </h3>
                      <span className="res-badge font-mono">Lv. {cm.level}</span>
                    </div>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {cm.chapter} · {cm.region}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  <span className="res-badge font-mono">HP {cm.hp}</span>
                  <span className="res-badge res-badge-gold">Weak: {cm.weakness}</span>
                </div>
                <div className="text-xs text-[var(--ink-secondary)] space-y-0.5">
                  {cm.resists && (
                    <p>
                      <strong className="text-[var(--ink-primary)]">Resists: </strong>
                      {cm.resists}
                    </p>
                  )}
                  <p>
                    <strong className="text-[var(--ink-primary)]">Drop: </strong>
                    {cm.drop} · <strong className="text-[var(--accent-azure)]">Reward: </strong>
                    {cm.reward}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 99 Tablet Shards & Oblivion Palace */}
      <section className="space-y-4" aria-labelledby="res-oblivion-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="res-oblivion-heading"
              className="font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              99 Tablet Shards &amp; Oblivion Palace
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Southeast of Grandport. Trade 60 shards for <em>Memento</em>, 89 for every
              trophy-needed Adamantite and Ancient Arm, and all 99 for Lightbringer.
            </p>
          </div>
          <span className="res-badge res-badge-azure font-mono">
            Milestones {oblivionDone} / 4
          </span>
        </div>

        <div className="res-card divide-y divide-[var(--border-subtle)]">
          {OBLIVION_MILESTONES.map((milestone) => {
            const isDone = milestone.trackableId ? Boolean(checked[milestone.trackableId]) : false;
            return (
              <div
                key={milestone.shards}
                className="p-3.5 sm:px-4 flex flex-wrap sm:flex-nowrap items-start gap-3"
              >
                {milestone.trackableId ? (
                  <label className="-m-1.5 p-1.5 mt-0 flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => onToggle(milestone.trackableId!)}
                      aria-label={`Mark Oblivion Palace ${milestone.shards} shards milestone complete`}
                      className="h-4 w-4 rounded accent-[var(--accent-azure)] cursor-pointer"
                    />
                  </label>
                ) : (
                  <span
                    className="mt-1.5 h-2 w-2 rounded-full bg-[var(--border-strong)] shrink-0 ml-1"
                    aria-hidden="true"
                  />
                )}
                <span className="res-badge res-badge-gold font-mono shrink-0">
                  {milestone.shards} Shards
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p
                    className={`text-sm font-semibold ${
                      milestone.trackableId && isDone
                        ? 'line-through text-[var(--ink-muted)]'
                        : 'text-[var(--ink-primary)]'
                    }`}
                  >
                    {milestone.chamber}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                    <SpoilerText text={milestone.rewards} spoilerSafe={spoilerSafe} />
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 13 Mysidia Radar Treasures (3 Checkable Tiers) */}
      <section className="space-y-4" aria-labelledby="res-radar-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="res-radar-heading"
              className="font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              Mysidia Radar Treasures (13 Pings · 3 Tiers)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Radar pings appear strictly in order (#1 through #13) on the Airship map as you bring
              Lid each hardware upgrade.
            </p>
          </div>
          <span className="res-badge res-badge-azure font-mono">
            Tiers {radarTiersDone} / 3
          </span>
        </div>

        <div className="space-y-4">
          {RADAR_TIER_GROUPS.map((group) => {
            const items = RADAR_TREASURES.filter((item) => item.tier === group.tier);
            const isTierDone = Boolean(checked[group.trackableId]);
            return (
              <div key={group.trackableId} className="res-card overflow-hidden">
                <div className="p-4 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <label
                      htmlFor={`res-radar-${group.trackableId}`}
                      className="-m-1.5 p-1.5 flex items-center cursor-pointer shrink-0"
                    >
                      <input
                        id={`res-radar-${group.trackableId}`}
                        type="checkbox"
                        checked={isTierDone}
                        onChange={() => onToggle(group.trackableId)}
                        aria-label={`Mark ${group.label} complete`}
                        className="mt-0.5 h-4 w-4 rounded accent-[var(--accent-azure)] cursor-pointer shrink-0"
                      />
                    </label>
                    <div>
                      <h3
                        className={`text-sm font-bold ${
                          isTierDone
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        <label
                          htmlFor={`res-radar-${group.trackableId}`}
                          className="cursor-pointer"
                        >
                          {group.label}
                        </label>
                      </h3>
                      <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                        {group.unlockNote}
                      </p>
                    </div>
                  </div>
                  <span className="res-badge font-mono">{items.length} caches</span>
                </div>
                <div className="overflow-x-auto p-3 sm:p-4">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-muted)]">
                        <th className="py-1.5 pr-3 font-semibold whitespace-nowrap">Ping</th>
                        <th className="py-1.5 px-3 font-semibold whitespace-nowrap">Reward</th>
                        <th className="py-1.5 pl-3 font-semibold">Location &amp; Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {items.map((radar) => (
                        <tr key={radar.number}>
                          <td className="py-2 pr-3 font-mono font-semibold text-[var(--accent-azure)]">
                            #{radar.number}
                          </td>
                          <td className="py-2 px-3 font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                            <SpoilerText text={radar.reward} spoilerSafe={spoilerSafe} />
                          </td>
                          <td className="py-2 pl-3 text-[var(--ink-secondary)]">
                            <SpoilerText text={radar.location} spoilerSafe={spoilerSafe} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5 Checkable Merchant Ships */}
      <section className="space-y-4" aria-labelledby="res-ships-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="res-ships-heading"
              className="font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              Roaming Merchant Ships (5 Vessels)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Hover the Airship directly over a sailing merchant vessel to buy its one-time rare
              stock.
            </p>
          </div>
          <span className="res-badge res-badge-gold font-mono">
            Purchased {shipsDone} / {MERCHANT_SHIPS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {MERCHANT_SHIPS.map((ship) => {
            const isDone = Boolean(checked[ship.trackableId]);
            return (
              <article key={ship.id} className="res-card p-4 space-y-2">
                <div className="flex items-start gap-2.5">
                  <label className="-m-1.5 p-1.5 mt-0 flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => onToggle(ship.trackableId)}
                      aria-label={`Mark Merchant Ship #${ship.number} purchased`}
                      className="h-4 w-4 rounded accent-[var(--accent-azure)] cursor-pointer"
                    />
                  </label>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <h3
                        className={`text-sm font-bold ${
                          isDone
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        Ship #{ship.number}: {ship.item}
                      </h3>
                      <span className="res-badge res-badge-gold font-mono">{ship.price}</span>
                    </div>
                    <p className="text-xs text-[var(--accent-azure)]">{ship.chapter}</p>
                  </div>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                  <SpoilerText text={ship.route} spoilerSafe={spoilerSafe} />
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* 12 One-Time Magic Pots */}
      <section className="space-y-3.5" aria-labelledby="res-magicpots-heading">
        <div>
          <h2
            id="res-magicpots-heading"
            className="font-display text-xl font-bold text-[var(--ink-primary)]"
          >
            Magic Pots (12 One-Time Dungeon Encounters)
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Magic Pots cannot take damage — use the exact MP item they ask for to win immediately
            for huge MRP (6,340 combined across all 12 pots).
          </p>
        </div>

        <div className="res-card overflow-x-auto p-3 sm:p-4">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-muted)]">
                <th className="py-2 pr-3 font-semibold">Pot Type</th>
                <th className="py-2 px-3 font-semibold">Level</th>
                <th className="py-2 px-3 font-semibold whitespace-nowrap">Give Item</th>
                <th className="py-2 px-3 font-semibold">Dungeons</th>
                <th className="py-2 pl-3 font-semibold">Reward / Drop</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {MAGIC_POTS.map((pot) => (
                <tr key={pot.name}>
                  <td className="py-2.5 pr-3 font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                    {pot.name}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[var(--ink-secondary)]">
                    Lv. {pot.level}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-[var(--accent-gold)] whitespace-nowrap">
                    {pot.requestedItem}
                  </td>
                  <td className="py-2.5 px-3 text-[var(--ink-secondary)]">
                    <SpoilerText text={pot.dungeons} spoilerSafe={spoilerSafe} />
                  </td>
                  <td className="py-2.5 pl-3 text-[var(--ink-secondary)]">{pot.rareDrop}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Minigames: Olderion Jump Rope & Mysidia Mog Tag */}
      <section className="space-y-4" aria-labelledby="res-minigames-heading">
        <h2
          id="res-minigames-heading"
          className="font-display text-xl font-bold text-[var(--ink-primary)]"
        >
          Town Minigames (Optional Mastery)
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Olderion Jump Rope */}
          <article className="res-card p-5 space-y-3.5">
            <div className="flex items-start gap-2.5">
              <label
                htmlFor="res-minigame-jump-rope"
                className="-m-1.5 p-1.5 flex items-center cursor-pointer shrink-0"
              >
                <input
                  id="res-minigame-jump-rope"
                  type="checkbox"
                  checked={Boolean(checked['col-jump-rope'])}
                  onChange={() => onToggle('col-jump-rope')}
                  aria-label="Mark Olderion Jump Rope (6 Prize Rounds · 60 Jumps) complete"
                  className="mt-0.5 h-4 w-4 rounded accent-[var(--accent-azure)] cursor-pointer shrink-0"
                />
              </label>
              <div>
                <h3
                  className={`font-display text-base font-bold ${
                    checked['col-jump-rope']
                      ? 'line-through text-[var(--ink-muted)]'
                      : 'text-[var(--ink-primary)]'
                  }`}
                >
                  <label htmlFor="res-minigame-jump-rope" className="cursor-pointer">
                    Olderion Jump Rope (6 Prize Rounds · 60 Jumps)
                  </label>
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Olderion plaza — never missable; rounds 4–6 unlock from Chapter 4 onward.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-muted)]">
                    <th className="py-1.5 pr-3 font-semibold">Jumps</th>
                    <th className="py-1.5 px-3 font-semibold">Chapter</th>
                    <th className="py-1.5 pl-3 font-semibold">Reward</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {JUMP_ROPE_ROUNDS.map((round) => (
                    <tr key={round.jumps}>
                      <td className="py-1.5 pr-3 font-mono font-semibold text-[var(--accent-azure)]">
                        {round.jumps}
                      </td>
                      <td className="py-1.5 px-3 text-[var(--ink-muted)]">{round.chapter}</td>
                      <td className="py-1.5 pl-3 text-[var(--ink-primary)]">{round.reward}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          {/* Mysidia Mog Tag */}
          <article className="res-card p-5 space-y-3.5">
            <div className="flex items-start gap-2.5">
              <label
                htmlFor="res-minigame-mog-tag"
                className="-m-1.5 p-1.5 flex items-center cursor-pointer shrink-0"
              >
                <input
                  id="res-minigame-mog-tag"
                  type="checkbox"
                  checked={Boolean(checked['col-mog-tag'])}
                  onChange={() => onToggle('col-mog-tag')}
                  aria-label="Mark Mysidia Mog Tag (All 3 Quests) complete"
                  className="mt-0.5 h-4 w-4 rounded accent-[var(--accent-azure)] cursor-pointer shrink-0"
                />
              </label>
              <div>
                <h3
                  className={`font-display text-base font-bold ${
                    checked['col-mog-tag']
                      ? 'line-through text-[var(--ink-muted)]'
                      : 'text-[var(--ink-primary)]'
                  }`}
                >
                  <label htmlFor="res-minigame-mog-tag" className="cursor-pointer">
                    Mysidia Mog Tag (All 3 Quests)
                  </label>
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Available from Chapter 5 in Mysidia, the Magiapolis. Unlimited 3-minute retries.
                </p>
              </div>
            </div>

            <ol className="space-y-2 text-xs text-[var(--ink-secondary)]">
              <li className="rounded-lg bg-[var(--surface-elevated)] px-3 py-2">
                <strong className="text-[var(--ink-primary)]">1. Mog Tag:</strong> Catch all 3
                Moogles in lower Mysidia →{' '}
                <span className="text-[var(--accent-gold)] font-semibold">Mist X-Potion</span>.
              </li>
              <li className="rounded-lg bg-[var(--surface-elevated)] px-3 py-2">
                <strong className="text-[var(--ink-primary)]">2. More Mog Tag:</strong> Catch 1
                Moogle in lower Mysidia and 2 in upper Mysidia →{' '}
                <span className="text-[var(--accent-gold)] font-semibold">Magicite</span>.
              </li>
              <li className="rounded-lg bg-[var(--surface-elevated)] px-3 py-2">
                <strong className="text-[var(--ink-primary)]">3. Even More Mog Tag:</strong> Catch
                all 3 faster Moogles across Mysidia →{' '}
                <span className="text-[var(--accent-gold)] font-semibold">
                  Magicite Cryst (early 3★ Vision Awakening!)
                </span>
                .
              </li>
            </ol>
          </article>
        </div>
      </section>
    </div>
  );
}

export default QuestsWorldView;
