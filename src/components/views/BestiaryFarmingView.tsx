import { useEffect, useMemo, useState } from 'react';
import type { BestiaryEntry, FarmingTarget, ViewId } from '../../types/guide';
import { BESTIARY_ENTRIES, FARMING_TARGETS } from '../../data/bestiaryFarmingData';
import { formatSpoilerText } from '../../lib/spoilerText';
import { SpoilerText } from '../ui/SpoilerText';

export interface BestiaryFarmingViewProps {
  spoilerSafe: boolean;
  onNavigate?: (view: ViewId, stopId?: string, query?: string) => void;
  initialQuery?: { query: string; seq: number } | null;
}

const BESTIARY_GEAR_LINK_BY_ID: Record<string, { label: string; query: string }> = {
  'be-guard-alpherg': { label: 'Ragnarok in Arms & Shops', query: 'Ragnarok' },
  'be-guard-aldhafera': { label: 'Sasuke’s Blade in Arms & Shops', query: 'Sasuke' },
  'be-guard-dabih': { label: 'Artemis Bow in Arms & Shops', query: 'Artemis Bow' },
  'be-guard-tegmine': { label: 'Thor’s Hammer in Arms & Shops', query: 'Thor’s Hammer' },
  'be-guard-elnath': { label: 'Last Resort in Arms & Shops', query: 'Last Resort' },
  'be-guard-alhena': { label: 'Arcturus in Arms & Shops', query: 'Arcturus' },
  'be-guard-sheratan': { label: 'Wizard’s Rod in Arms & Shops', query: 'Wizard’s Rod' },
  'be-guard-nunki': { label: 'Fire Birch in Arms & Shops', query: 'Fire Birch' },
  'be-guard-sadalsuud': { label: 'Tatenashi Armor in Arms & Shops', query: 'Tatenashi' },
  'be-guard-vindemiatrix': { label: 'Mirage Vest in Arms & Shops', query: 'Mirage Vest' },
  'be-guard-shaula': { label: 'Lordly Robes in Arms & Shops', query: 'Lordly Robes' },
  'be-guard-brachium': { label: 'Gold Hairpin in Arms & Shops', query: 'Gold Hairpin' },
  'be-colo-brawler': { label: 'Adamantite Forge in Arms & Shops', query: 'Adamantite' },
  'be-colo-malboro-queen': { label: 'Super Ribbon in Arms & Shops', query: 'Super Ribbon' },
  'be-gilgamesh-rematch': { label: 'Genji Gear in Arms & Shops', query: 'Genji' },
  'be-ultima-weapon': { label: 'Ultima Reactor in Arms & Shops', query: 'Ultima Reactor' },
};

function getBestiaryGearLink(entry: BestiaryEntry): { label: string; query: string } | null {
  if (BESTIARY_GEAR_LINK_BY_ID[entry.id]) return BESTIARY_GEAR_LINK_BY_ID[entry.id];
  if (entry.dropsAndSteals.includes('Drop: Ribbon')) {
    return { label: 'Ribbon in Arms & Shops', query: 'Ribbon' };
  }
  if (entry.dropsAndSteals.includes('Champion Final Badge')) {
    return { label: 'Champion Badge in Arms & Shops', query: 'Champion Final Badge' };
  }
  return null;
}

type CategoryFilter = 'all' | BestiaryEntry['category'];
type ElementFilter =
  | 'All'
  | 'Fire'
  | 'Ice'
  | 'Lightning'
  | 'Wind'
  | 'Earth'
  | 'Water'
  | 'Light'
  | 'Dark'
  | 'None';
type FarmingGoalFilter = 'All' | FarmingTarget['goal'];

const CATEGORY_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'story', label: 'Story Bosses' },
  { id: 'esper', label: 'Espers' },
  { id: 'cave-master', label: 'Cave Masters' },
  { id: 'guardian', label: 'Chamber Guardians' },
  { id: 'colosseum', label: 'Colosseum' },
  { id: 'superboss', label: 'Superbosses' },
  { id: 'farming', label: 'Farming' },
];

const CATEGORY_LABELS: Record<BestiaryEntry['category'], string> = {
  story: 'Story Boss',
  esper: 'Esper',
  'cave-master': 'Cave Master',
  guardian: 'Chamber Guardian',
  colosseum: 'Colosseum',
  superboss: 'Superboss',
  farming: 'Farming Target',
};

const ELEMENT_OPTIONS: ElementFilter[] = [
  'All',
  'Fire',
  'Ice',
  'Lightning',
  'Wind',
  'Earth',
  'Water',
  'Light',
  'Dark',
  'None',
];

const FARMING_GOALS: FarmingGoalFilter[] = ['All', 'EXP', 'Gil', 'MRP', 'Resonance'];

export function BestiaryFarmingView({
  spoilerSafe,
  onNavigate,
  initialQuery,
}: BestiaryFarmingViewProps) {
  const [searchQuery, setSearchQuery] = useState(() => initialQuery?.query ?? '');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [elementFilter, setElementFilter] = useState<ElementFilter>('All');
  const [farmingGoal, setFarmingGoal] = useState<FarmingGoalFilter>('All');

  useEffect(() => {
    if (!initialQuery?.query) return;
    setSearchQuery(initialQuery.query);
    setCategoryFilter('all');
    setElementFilter('All');
  }, [initialQuery]);

  const indexedEntries = useMemo(
    () =>
      BESTIARY_ENTRIES.map((entry) => ({
        entry,
        haystack: formatSpoilerText(
          `${entry.name} ${entry.chapter} ${entry.location} ${entry.species} ${entry.weaknesses} ${entry.resists} ${entry.dropsAndSteals} ${entry.tactics}`,
          spoilerSafe,
        ).toLowerCase(),
      })),
    [spoilerSafe],
  );

  const filteredEntries = useMemo(() => {
    const terms = searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const elementRegex =
      elementFilter !== 'All' && elementFilter !== 'None'
        ? new RegExp(`\\b${elementFilter}\\b`, 'i')
        : null;

    return indexedEntries
      .filter(({ entry, haystack }) => {
        if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;

        if (elementFilter === 'None') {
          if (!entry.weaknesses.toLowerCase().startsWith('none')) return false;
        } else if (elementRegex && !elementRegex.test(entry.weaknesses)) {
          return false;
        }

        if (terms.length > 0 && !terms.every((term) => haystack.includes(term))) {
          return false;
        }

        return true;
      })
      .map(({ entry }) => entry);
  }, [indexedEntries, searchQuery, categoryFilter, elementFilter]);

  const filteredFarming = useMemo(
    () =>
      farmingGoal === 'All'
        ? FARMING_TARGETS
        : FARMING_TARGETS.filter((target) => target.goal === farmingGoal),
    [farmingGoal],
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 || categoryFilter !== 'all' || elementFilter !== 'All';

  return (
    <div className="space-y-8">
      {/* No In-Game Bestiary & Libra Note */}
      <div className="res-callout-azure p-4 text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]">
        <strong className="text-[var(--accent-azure)]">Good to Know: </strong>
        <em>Final Fantasy Resonance</em> does not include an in-game Bestiary menu. Cast{' '}
        <strong className="text-[var(--ink-primary)]">Libra</strong> (learned by Nichol, Leah, and
        Cloud) during battle to inspect HP, weaknesses, and resistances on the fly. All HP values
        listed below are for <strong className="text-[var(--ink-primary)]">Normal</strong>{' '}
        difficulty.
      </div>

      {/* Boss & Rare Enemy Search + Filters */}
      <section className="space-y-4" aria-labelledby="res-bestiary-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="res-bestiary-heading"
              className="font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              Boss &amp; Rare Enemy Reference
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Search by boss name, chapter, location, weakness, steal, or species.
            </p>
          </div>
          <span className="font-mono text-xs text-[var(--ink-muted)]">
            Showing {filteredEntries.length} of {BESTIARY_ENTRIES.length}
          </span>
        </div>

        <div className="res-card p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="res-bestiary-search" className="sr-only">
              Search bosses and rare enemies
            </label>
            <input
              id="res-bestiary-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search boss name, location, weakness, or drop (e.g., Siren, Ice, Ribbon)…"
              className="res-input flex-1 min-w-[220px] px-3 py-2"
            />
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                  setElementFilter('All');
                }}
                className="res-btn res-btn-secondary"
              >
                Clear Filters
              </button>
            )}
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3"
            role="group"
            aria-label="Filter enemies by category"
          >
            <span className="text-xs font-semibold text-[var(--ink-muted)] mr-1">Category:</span>
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={categoryFilter === tab.id}
                onClick={() => setCategoryFilter(tab.id)}
                className={`res-btn min-h-8 px-2.5 py-1 ${
                  categoryFilter === tab.id ? 'res-btn-active' : 'res-btn-ghost'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3"
            role="group"
            aria-label="Filter enemies by element weakness"
          >
            <span className="text-xs font-semibold text-[var(--ink-muted)] mr-1">Weakness:</span>
            {ELEMENT_OPTIONS.map((element) => (
              <button
                key={element}
                type="button"
                aria-pressed={elementFilter === element}
                onClick={() => setElementFilter(element)}
                className={`res-btn min-h-8 px-2.5 py-1 ${
                  elementFilter === element ? 'res-btn-active' : 'res-btn-ghost'
                }`}
              >
                {element === 'All' ? 'All Elements' : element}
              </button>
            ))}
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="res-card p-6 text-center space-y-3">
            <p className="text-sm text-[var(--ink-secondary)]">
              No enemies match your current search and filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('all');
                setElementFilter('All');
              }}
              className="res-btn res-btn-secondary"
            >
              Reset Enemy Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredEntries.map((entry) => (
              <article
                key={entry.id}
                className={`p-4 sm:p-5 space-y-3 ${
                  entry.category === 'superboss' ? 'res-moment-card' : 'res-card'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[var(--ink-primary)]">
                      <SpoilerText text={entry.name} spoilerSafe={spoilerSafe} />
                    </h3>
                    <span
                      className={`res-badge ${
                        entry.category === 'superboss'
                          ? 'res-badge-crimson'
                          : entry.category === 'esper'
                            ? 'res-badge-gold'
                            : 'res-badge-azure'
                      }`}
                    >
                      {CATEGORY_LABELS[entry.category]}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {entry.chapter} ·{' '}
                    <SpoilerText text={entry.location} spoilerSafe={spoilerSafe} />
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="res-badge font-mono">{entry.level}</span>
                  {entry.hp && <span className="res-badge font-mono">HP {entry.hp}</span>}
                  {entry.stagger && (
                    <span className="res-badge font-mono">Stagger {entry.stagger}</span>
                  )}
                  <span className="res-badge">{entry.species}</span>
                </div>

                <div className="space-y-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  <p>
                    <strong className="text-[var(--accent-gold)]">Weaknesses: </strong>
                    <SpoilerText text={entry.weaknesses} spoilerSafe={spoilerSafe} />
                  </p>
                  <p>
                    <strong className="text-[var(--ink-primary)]">Resists: </strong>
                    <SpoilerText text={entry.resists} spoilerSafe={spoilerSafe} />
                  </p>
                  <p>
                    <strong className="text-[var(--ink-primary)]">Drops / Steals: </strong>
                    <SpoilerText text={entry.dropsAndSteals} spoilerSafe={spoilerSafe} />
                  </p>
                  <p className="rounded-lg bg-[var(--surface-elevated)] px-3 py-2 text-[var(--ink-primary)]">
                    <strong className="text-[var(--accent-azure)]">Tactics: </strong>
                    <SpoilerText text={entry.tactics} spoilerSafe={spoilerSafe} />
                  </p>
                  {onNavigate &&
                    (() => {
                      const gearLink = getBestiaryGearLink(entry);
                      if (!gearLink) return null;
                      return (
                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => onNavigate('arms-gear', undefined, gearLink.query)}
                            className="res-btn res-btn-ghost min-h-8 px-2.5 py-1 text-[var(--accent-azure)]"
                          >
                            {gearLink.label} →
                          </button>
                        </div>
                      );
                    })()}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* EXP, Gil, MRP & 400-Resonance Farming Guide */}
      <section className="space-y-4" aria-labelledby="res-farming-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="res-farming-heading"
              className="font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              EXP, Gil, MRP &amp; 400-Resonance Farming Guide
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Remember Battle Result Multipliers: No Damage gives 1.2× EXP, Overkill gives 1.3×
              Gil, and Stagger Finish gives 1.3× MRP. Expert difficulty also multiplies MRP by 1.5×.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter farming targets by goal">
            {FARMING_GOALS.map((goal) => (
              <button
                key={goal}
                type="button"
                aria-pressed={farmingGoal === goal}
                onClick={() => setFarmingGoal(goal)}
                className={`res-btn min-h-8 px-2.5 py-1 ${
                  farmingGoal === goal ? 'res-btn-active' : 'res-btn-ghost'
                }`}
              >
                {goal}
              </button>
            ))}
          </div>
        </div>

        <div className="res-callout-gold p-4 text-xs sm:text-sm leading-relaxed text-[var(--ink-primary)]">
          <strong className="text-[var(--accent-gold)]">
            Update v1.0.2.0 Speed Tip — 3D Resonance Movie Skip:{' '}
          </strong>
          Before farming 400 Resonances (<em>Resonance Rapid Fire</em>), turn on{' '}
          <strong>Options → Gameplay → 3D Resonance Movies → Skip</strong>. Pair a fast solo hero
          using Firion’s <strong>Bladeblitz</strong> + Leah or Ayaka’s healing Resonance in{' '}
          <strong>Colosseum Brawler Battle 4 (5 Flan Princesses)</strong> to rack up 5 Staggers
          and 1 Resonance every single turn without accidentally finishing the fight.
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredFarming.map((farm) => (
            <article
              key={`${farm.goal}-${farm.target}`}
              className={`p-4 sm:p-5 space-y-2.5 ${
                farm.goal === 'Resonance' ? 'res-moment-card' : 'res-card'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`res-badge ${
                    farm.goal === 'Resonance'
                      ? 'res-badge-gold'
                      : farm.goal === 'EXP'
                        ? 'res-badge-azure'
                        : farm.goal === 'Gil'
                          ? 'res-badge-emerald'
                          : 'res-badge'
                  }`}
                >
                  {farm.goal} Farm
                </span>
                <span className="res-badge">{farm.chapter}</span>
              </div>

              <h3 className="font-display text-base font-bold text-[var(--ink-primary)]">
                <SpoilerText text={farm.target} spoilerSafe={spoilerSafe} />
              </h3>

              <div className="space-y-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                <p>
                  <strong className="text-[var(--ink-primary)]">Location: </strong>
                  <SpoilerText text={farm.location} spoilerSafe={spoilerSafe} />
                </p>
                <p>
                  <strong className="text-[var(--accent-gold)]">Yield: </strong>
                  <SpoilerText text={farm.yieldNote} spoilerSafe={spoilerSafe} />
                </p>
                <p className="rounded-lg bg-[var(--surface-elevated)] px-3 py-2 text-[var(--ink-primary)]">
                  <strong className="text-[var(--accent-azure)]">Best Setup: </strong>
                  <SpoilerText text={farm.setup} spoilerSafe={spoilerSafe} />
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default BestiaryFarmingView;
