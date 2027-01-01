import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BestiaryEntry,
  BestiarySubTab,
  FarmingTarget,
  FullBestiaryRegion,
  StealDropCategory,
  ViewId,
} from '../../types/guide';
import { BESTIARY_ENTRIES, FARMING_TARGETS } from '../../data/bestiaryFarmingData';
import { formatSpoilerText } from '../../lib/spoilerText';
import { SpoilerText } from '../ui/SpoilerText';

type CatalogModule = typeof import('../../data/fullBestiaryCatalog');

let cachedCatalogMod: CatalogModule | null = null;
let pendingCatalogMod: Promise<CatalogModule> | null = null;

function loadCatalogModule(): Promise<CatalogModule> {
  if (cachedCatalogMod) return Promise.resolve(cachedCatalogMod);
  if (!pendingCatalogMod) {
    pendingCatalogMod = import('../../data/fullBestiaryCatalog')
      .then((mod) => {
        cachedCatalogMod = mod;
        return mod;
      })
      .catch((err) => {
        pendingCatalogMod = null;
        throw err;
      });
  }
  return pendingCatalogMod;
}

export interface BestiaryFarmingViewProps {
  spoilerSafe: boolean;
  onNavigate?: (view: ViewId, stopId?: string, query?: string, bestiaryTab?: BestiarySubTab) => void;
  initialQuery?: { query: string; bestiaryTab?: BestiarySubTab; seq: number } | null;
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
type CatalogKindFilter = 'all' | 'enemy' | 'boss';
type CatalogLootFilter = 'all' | 'steal' | 'drop';
type LootMethodFilter = 'all' | 'steal' | 'drop';

const PAGE_SIZE = 24;

const SUB_TABS: { id: BestiarySubTab; label: string }[] = [
  { id: 'curated', label: 'Key Bosses & Farming' },
  { id: 'catalog', label: 'Complete Bestiary (409)' },
  { id: 'loot', label: 'Steal & Drop Index (129)' },
];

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

function rankTextMatch(primary: string, query: string): number {
  if (!query) return 0;
  if (primary === query) return 4;
  if (primary.startsWith(query)) return 3;
  if (primary.includes(` ${query}`) || primary.includes(`(${query}`)) return 2;
  if (primary.includes(query)) return 1;
  return 0;
}

function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalItems === 0 || totalPages <= 1) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <nav
      aria-label="Bestiary page navigation"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-2.5 text-xs"
    >
      <span className="font-mono text-[var(--ink-muted)]">
        Showing {start}–{end} of {totalItems} · Page {page} / {totalPages}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="res-btn res-btn-secondary min-h-8 px-2.5 py-1"
        >
          ← Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="res-btn res-btn-secondary min-h-8 px-2.5 py-1"
        >
          Next →
        </button>
      </div>
    </nav>
  );
}

export function BestiaryFarmingView({
  spoilerSafe,
  onNavigate,
  initialQuery,
}: BestiaryFarmingViewProps) {
  const [subTab, setSubTab] = useState<BestiarySubTab>(() => initialQuery?.bestiaryTab ?? 'curated');
  const tabRefs = useRef<Record<BestiarySubTab, HTMLButtonElement | null>>({
    curated: null,
    catalog: null,
    loot: null,
  });

  // Curated boss & farming filters
  const [searchQuery, setSearchQuery] = useState(() =>
    (initialQuery?.bestiaryTab ?? 'curated') === 'curated' ? (initialQuery?.query ?? '') : '',
  );
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [elementFilter, setElementFilter] = useState<ElementFilter>('All');
  const [farmingGoal, setFarmingGoal] = useState<FarmingGoalFilter>('All');

  // Lazy-loaded full catalog module
  const [catalogMod, setCatalogMod] = useState<CatalogModule | null>(() => cachedCatalogMod);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState(false);

  // Full 409-enemy catalog filters
  const [catQuery, setCatQuery] = useState(() =>
    initialQuery?.bestiaryTab === 'catalog' ? (initialQuery?.query ?? '') : '',
  );
  const [catKind, setCatKind] = useState<CatalogKindFilter>('all');
  const [catRegion, setCatRegion] = useState<'All' | FullBestiaryRegion>('All');
  const [catSpecies, setCatSpecies] = useState<string>('All');
  const [catElement, setCatElement] = useState<ElementFilter>('All');
  const [catLoot, setCatLoot] = useState<CatalogLootFilter>('all');
  const [catPage, setCatPage] = useState(1);

  // 129-item Steal & Drop Index filters
  const [lootQuery, setLootQuery] = useState(() =>
    initialQuery?.bestiaryTab === 'loot' ? (initialQuery?.query ?? '') : '',
  );
  const [lootCategory, setLootCategory] = useState<'All' | StealDropCategory>('All');
  const [lootMethod, setLootMethod] = useState<LootMethodFilter>('all');
  const [lootPage, setLootPage] = useState(1);

  const ensureCatalogLoaded = useCallback(() => {
    if (cachedCatalogMod) {
      setCatalogMod(cachedCatalogMod);
      setCatalogError(false);
      return;
    }
    setCatalogLoading(true);
    setCatalogError(false);
    loadCatalogModule()
      .then((mod) => {
        setCatalogMod(mod);
        setCatalogLoading(false);
      })
      .catch(() => {
        setCatalogError(true);
        setCatalogLoading(false);
      });
  }, []);

  useEffect(() => {
    if (subTab === 'catalog' || subTab === 'loot') {
      ensureCatalogLoaded();
    }
  }, [subTab, ensureCatalogLoaded]);

  useEffect(() => {
    if (!initialQuery) return;
    const targetTab: BestiarySubTab = initialQuery.bestiaryTab ?? 'curated';
    setSubTab(targetTab);
    if (targetTab === 'catalog') {
      setCatQuery(initialQuery.query);
      setCatKind('all');
      setCatRegion('All');
      setCatSpecies('All');
      setCatElement('All');
      setCatLoot('all');
      setCatPage(1);
    } else if (targetTab === 'loot') {
      setLootQuery(initialQuery.query);
      setLootCategory('All');
      setLootMethod('all');
      setLootPage(1);
    } else {
      setSearchQuery(initialQuery.query);
      setCategoryFilter('all');
      setElementFilter('All');
      setFarmingGoal('All');
    }
  }, [initialQuery]);

  // Reset pagination when catalog/loot filters change
  useEffect(() => {
    setCatPage(1);
  }, [catQuery, catKind, catRegion, catSpecies, catElement, catLoot]);

  useEffect(() => {
    setLootPage(1);
  }, [lootQuery, lootCategory, lootMethod]);

  // Curated boss search & filtering
  const indexedEntries = useMemo(
    () =>
      BESTIARY_ENTRIES.map((entry) => {
        const displayName = formatSpoilerText(entry.name, spoilerSafe).toLowerCase();
        const safeAlias = spoilerSafe ? '' : formatSpoilerText(entry.name, true).toLowerCase();
        return {
          entry,
          displayName,
          safeAlias,
          haystack: `${formatSpoilerText(
            `${entry.name} ${entry.chapter} ${entry.location} ${entry.species} ${entry.weaknesses} ${entry.resists} ${entry.dropsAndSteals} ${entry.tactics}`,
            spoilerSafe,
          ).toLowerCase()} ${safeAlias}`,
        };
      }),
    [spoilerSafe],
  );

  const filteredEntries = useMemo(() => {
    const cleaned = searchQuery.trim().toLowerCase();
    const terms = cleaned.split(/\s+/).filter(Boolean);
    const elementRegex =
      elementFilter !== 'All' && elementFilter !== 'None'
        ? new RegExp(`\\b${elementFilter}\\b`, 'i')
        : null;

    const matched = indexedEntries.filter(({ entry, haystack }) => {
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
    });

    if (cleaned) {
      matched.sort((a, b) => {
        const ra = Math.max(
          rankTextMatch(a.displayName, cleaned),
          a.safeAlias ? rankTextMatch(a.safeAlias, cleaned) : 0,
        );
        const rb = Math.max(
          rankTextMatch(b.displayName, cleaned),
          b.safeAlias ? rankTextMatch(b.safeAlias, cleaned) : 0,
        );
        return rb - ra;
      });
    }

    return matched.map(({ entry }) => entry);
  }, [indexedEntries, searchQuery, categoryFilter, elementFilter]);

  const filteredFarming = useMemo(
    () =>
      farmingGoal === 'All'
        ? FARMING_TARGETS
        : FARMING_TARGETS.filter((target) => target.goal === farmingGoal),
    [farmingGoal],
  );

  // Full 409-enemy catalog indexing & filtering
  const speciesOptions = useMemo(() => {
    if (!catalogMod) return [];
    const set = new Set<string>();
    for (const e of catalogMod.FULL_BESTIARY_CATALOG) set.add(e.species);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [catalogMod]);

  const indexedCatalog = useMemo(() => {
    if (!catalogMod) return [];
    return catalogMod.FULL_BESTIARY_CATALOG.map((entry) => {
      const formLoot = entry.forms
        .flatMap((f) => [f.drop !== 'None' ? f.drop : '', f.steal !== 'None' ? f.steal : '', f.note ?? ''])
        .filter(Boolean)
        .join(' ');
      const displayName = formatSpoilerText(entry.name, spoilerSafe).toLowerCase();
      const safeAlias = spoilerSafe ? '' : formatSpoilerText(entry.name, true).toLowerCase();
      return {
        entry,
        displayName,
        safeAlias,
        haystack: `${formatSpoilerText(
          `${entry.name} ${entry.species} ${entry.levelDisplay} ${entry.weaknesses} ${entry.resists} ${entry.locations.join(' ')} ${formLoot}`,
          spoilerSafe,
        ).toLowerCase()} ${safeAlias}`,
      };
    });
  }, [catalogMod, spoilerSafe]);

  const filteredCatalog = useMemo(() => {
    const cleaned = catQuery.trim().toLowerCase();
    const terms = cleaned.split(/\s+/).filter(Boolean);
    const elementRegex =
      catElement !== 'All' && catElement !== 'None'
        ? new RegExp(`\\b${catElement}\\b`, 'i')
        : null;

    const matched = indexedCatalog.filter(({ entry, haystack }) => {
      if (catKind !== 'all' && entry.kind !== catKind) return false;
      if (catRegion !== 'All' && !entry.regions.includes(catRegion)) return false;
      if (catSpecies !== 'All' && entry.species !== catSpecies) return false;
      if (catLoot === 'steal' && !entry.hasSteal) return false;
      if (catLoot === 'drop' && !entry.hasDrop) return false;
      if (catElement === 'None') {
        if (entry.weaknesses !== 'None') return false;
      } else if (elementRegex && !elementRegex.test(entry.weaknesses)) {
        return false;
      }
      if (terms.length > 0 && !terms.every((t) => haystack.includes(t))) return false;
      return true;
    });

    if (cleaned) {
      matched.sort((a, b) => {
        const ra = Math.max(
          rankTextMatch(a.displayName, cleaned),
          a.safeAlias ? rankTextMatch(a.safeAlias, cleaned) : 0,
        );
        const rb = Math.max(
          rankTextMatch(b.displayName, cleaned),
          b.safeAlias ? rankTextMatch(b.safeAlias, cleaned) : 0,
        );
        return rb - ra;
      });
    }

    return matched.map(({ entry }) => entry);
  }, [indexedCatalog, catQuery, catKind, catRegion, catSpecies, catElement, catLoot]);

  const catTotalPages = Math.max(1, Math.ceil(filteredCatalog.length / PAGE_SIZE));
  const safeCatPage = Math.min(catPage, catTotalPages);
  const pagedCatalog = useMemo(
    () => filteredCatalog.slice((safeCatPage - 1) * PAGE_SIZE, safeCatPage * PAGE_SIZE),
    [filteredCatalog, safeCatPage],
  );

  // 129-item Steal & Drop Index filtering
  const indexedLoot = useMemo(() => {
    if (!catalogMod) return [];
    return catalogMod.STEAL_DROP_INDEX.map((item) => {
      const displayName = item.item.toLowerCase();
      const safeAliases = spoilerSafe
        ? ''
        : item.sources.map((s) => formatSpoilerText(s.enemyName, true).toLowerCase()).join(' ');
      return {
        item,
        displayName,
        haystack: `${formatSpoilerText(
          `${item.item} ${item.category} ${item.sources
            .map((s) => `${s.enemyName} ${s.enemyLevel} ${s.method} ${s.rateNote} ${s.locations.join(' ')}`)
            .join(' ')}`,
          spoilerSafe,
        ).toLowerCase()} ${safeAliases}`,
      };
    });
  }, [catalogMod, spoilerSafe]);

  const filteredLoot = useMemo(() => {
    const cleaned = lootQuery.trim().toLowerCase();
    const terms = cleaned.split(/\s+/).filter(Boolean);
    const matched = indexedLoot.filter(({ item, haystack }) => {
      if (lootCategory !== 'All' && item.category !== lootCategory) return false;
      if (lootMethod !== 'all' && !item.sources.some((s) => s.method === lootMethod)) {
        return false;
      }
      if (terms.length > 0 && !terms.every((t) => haystack.includes(t))) return false;
      return true;
    });
    if (cleaned) {
      matched.sort((a, b) => rankTextMatch(b.displayName, cleaned) - rankTextMatch(a.displayName, cleaned));
    }
    return matched.map(({ item }) => item);
  }, [indexedLoot, lootQuery, lootCategory, lootMethod]);

  const lootTotalPages = Math.max(1, Math.ceil(filteredLoot.length / PAGE_SIZE));
  const safeLootPage = Math.min(lootPage, lootTotalPages);
  const pagedLoot = useMemo(
    () => filteredLoot.slice((safeLootPage - 1) * PAGE_SIZE, safeLootPage * PAGE_SIZE),
    [filteredLoot, safeLootPage],
  );

  const hasCuratedFilters =
    searchQuery.trim().length > 0 || categoryFilter !== 'all' || elementFilter !== 'All';
  const hasCatalogFilters =
    catQuery.trim().length > 0 ||
    catKind !== 'all' ||
    catRegion !== 'All' ||
    catSpecies !== 'All' ||
    catElement !== 'All' ||
    catLoot !== 'all';
  const hasLootFilters =
    lootQuery.trim().length > 0 || lootCategory !== 'All' || lootMethod !== 'all';

  const jumpToCatalogEnemy = (enemyNameTokenized: string) => {
    setSubTab('catalog');
    setCatQuery(formatSpoilerText(enemyNameTokenized, spoilerSafe));
    setCatKind('all');
    setCatRegion('All');
    setCatSpecies('All');
    setCatElement('All');
    setCatLoot('all');
    setCatPage(1);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      {/* No In-Game Bestiary & Libra Note */}
      <div className="res-callout-azure p-4 text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]">
        <strong className="text-[var(--accent-azure)]">Good to Know: </strong>
        <em>Final Fantasy Resonance</em> does not include an in-game Bestiary menu. Cast{' '}
        <strong className="text-[var(--ink-primary)]">Libra</strong> (learned by Nichol, Leah, and
        Cloud) during battle to inspect HP, weaknesses, and resistances on the fly. All HP values
        listed below are for <strong className="text-[var(--ink-primary)]">Normal</strong>{' '}
        difficulty.
      </div>

      {/* Calm 3-Tab Sub-View Switcher (Full WAI-ARIA Tabs Pattern) */}
      <div
        role="tablist"
        aria-label="Bestiary and loot sections"
        className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] pb-3"
        onKeyDown={(e) => {
          const currentIdx = SUB_TABS.findIndex((t) => t.id === subTab);
          if (currentIdx === -1) return;
          let nextIdx: number | null = null;
          if (e.key === 'ArrowRight') nextIdx = (currentIdx + 1) % SUB_TABS.length;
          else if (e.key === 'ArrowLeft')
            nextIdx = (currentIdx - 1 + SUB_TABS.length) % SUB_TABS.length;
          else if (e.key === 'Home') nextIdx = 0;
          else if (e.key === 'End') nextIdx = SUB_TABS.length - 1;
          if (nextIdx !== null) {
            e.preventDefault();
            const nextTab = SUB_TABS[nextIdx].id;
            setSubTab(nextTab);
            tabRefs.current[nextTab]?.focus();
          }
        }}
      >
        {SUB_TABS.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              id={`res-bestiary-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`res-bestiary-panel-${tab.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setSubTab(tab.id)}
              className={`res-btn px-3.5 py-2 ${active ? 'res-btn-active' : 'res-btn-secondary'}`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Curated Key Bosses & Farming Guide */}
      {subTab === 'curated' && (
        <div
          id="res-bestiary-panel-curated"
          role="tabpanel"
          aria-labelledby="res-bestiary-tab-curated"
          className="space-y-8"
        >
          <section className="space-y-4" aria-labelledby="res-bestiary-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2
                  id="res-bestiary-heading"
                  className="font-display text-xl font-bold text-[var(--ink-primary)]"
                >
                  Boss &amp; Rare Enemy Tactics
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Battle strategies for every story boss, Esper, Cave Master, Chamber Guardian,
                  Colosseum league, and superboss.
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
                  placeholder="Search boss name, chapter, weakness, or drop (e.g., Siren, Ice, Ribbon)…"
                  className="res-input flex-1 min-w-[220px] px-3 py-2"
                />
                {hasCuratedFilters && (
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
                  No boss guides match your current search. Try searching the full 409-enemy
                  Bestiary or Steal &amp; Drop Index above!
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('all');
                      setElementFilter('All');
                    }}
                    className="res-btn res-btn-secondary"
                  >
                    Reset Filters
                  </button>
                  {searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setCatQuery(searchQuery.trim());
                        setCatKind('all');
                        setCatRegion('All');
                        setCatSpecies('All');
                        setCatElement('All');
                        setCatLoot('all');
                        setCatPage(1);
                        setSubTab('catalog');
                      }}
                      className="res-btn res-btn-primary"
                    >
                      Search All 409 Enemies →
                    </button>
                  )}
                </div>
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
                  Remember Battle Result Multipliers: No Damage gives 1.2× EXP, Overkill gives
                  1.3× Gil, and Stagger Finish gives 1.3× MRP. Expert difficulty also multiplies MRP
                  by 1.5×.
                </p>
              </div>
              <div
                className="flex flex-wrap items-center gap-1"
                role="group"
                aria-label="Filter farming targets by goal"
              >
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
              <strong>Options → Gameplay → 3D Resonance Movies → Skip</strong>. Pair a fast solo
              hero using Firion’s <strong>Bladeblitz</strong> + Leah or Ayaka’s healing Resonance in{' '}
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
      )}

      {/* TAB 2: Complete 409-Enemy Bestiary */}
      {subTab === 'catalog' && (
        <section
          id="res-bestiary-panel-catalog"
          role="tabpanel"
          aria-labelledby="res-bestiary-tab-catalog"
          className="space-y-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2
                id="res-full-bestiary-heading"
                className="font-display text-xl font-bold text-[var(--ink-primary)]"
              >
                Complete Bestiary (409 Enemies)
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Every regular enemy and boss you can fight in the game, with per-location forms,
                weaknesses, resistances, EXP, Gil, drops, and steals. Percentage loot rates are
                community-reported.
              </p>
            </div>
            {catalogMod && (
              <span className="font-mono text-xs text-[var(--ink-muted)]">
                {filteredCatalog.length} of {catalogMod.FULL_BESTIARY_CATALOG.length} matching
              </span>
            )}
          </div>

          {catalogLoading && (
            <div role="status" className="res-card p-6 text-center text-sm text-[var(--ink-muted)]">
              Loading all 409 Bestiary entries…
            </div>
          )}

          {catalogError && (
            <div role="alert" className="res-card p-6 text-center space-y-3">
              <p className="text-sm text-[var(--accent-crimson)]">
                Could not load the Complete Bestiary right now.
              </p>
              <button
                type="button"
                onClick={ensureCatalogLoaded}
                className="res-btn res-btn-secondary"
              >
                Try Again
              </button>
            </div>
          )}

          {catalogMod && (
            <>
              <div className="res-card p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="res-catalog-search" className="sr-only">
                    Search all 409 enemies
                  </label>
                  <input
                    id="res-catalog-search"
                    type="search"
                    value={catQuery}
                    onChange={(e) => setCatQuery(e.target.value)}
                    placeholder="Search enemy name, area, species, weakness, or item (e.g., Gargoyle, Vita Cloak, Dragon’s Maw)…"
                    className="res-input flex-1 min-w-[220px] px-3 py-2"
                  />
                  {hasCatalogFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setCatQuery('');
                        setCatKind('all');
                        setCatRegion('All');
                        setCatSpecies('All');
                        setCatElement('All');
                        setCatLoot('all');
                      }}
                      className="res-btn res-btn-secondary"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 border-t border-[var(--border-subtle)] pt-3 text-xs">
                  <label className="space-y-1">
                    <span className="block font-semibold text-[var(--ink-muted)]">Region</span>
                    <select
                      value={catRegion}
                      onChange={(e) => setCatRegion(e.target.value as 'All' | FullBestiaryRegion)}
                      className="res-input w-full px-2.5 py-2"
                    >
                      <option value="All">All Regions</option>
                      {catalogMod.FULL_BESTIARY_REGIONS.map((region) => (
                        <option key={region} value={region}>
                          {region}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="block font-semibold text-[var(--ink-muted)]">Species</span>
                    <select
                      value={catSpecies}
                      onChange={(e) => setCatSpecies(e.target.value)}
                      className="res-input w-full px-2.5 py-2"
                    >
                      <option value="All">All Species</option>
                      {speciesOptions.map((sp) => (
                        <option key={sp} value={sp}>
                          {sp}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="block font-semibold text-[var(--ink-muted)]">Weakness</span>
                    <select
                      value={catElement}
                      onChange={(e) => setCatElement(e.target.value as ElementFilter)}
                      className="res-input w-full px-2.5 py-2"
                    >
                      {ELEMENT_OPTIONS.map((el) => (
                        <option key={el} value={el}>
                          {el === 'All' ? 'All Elements' : el}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="block font-semibold text-[var(--ink-muted)]">Loot Filter</span>
                    <select
                      value={catLoot}
                      onChange={(e) => setCatLoot(e.target.value as CatalogLootFilter)}
                      className="res-input w-full px-2.5 py-2"
                    >
                      <option value="all">All Enemies</option>
                      <option value="steal">Has Stealable Item</option>
                      <option value="drop">Has Item Drop</option>
                    </select>
                  </label>
                </div>

                <div
                  className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3"
                  role="group"
                  aria-label="Filter by enemy type"
                >
                  <span className="text-xs font-semibold text-[var(--ink-muted)] mr-1">Type:</span>
                  {(
                    [
                      { id: 'all', label: 'All (409)' },
                      { id: 'enemy', label: 'Regular Enemies (292)' },
                      { id: 'boss', label: 'Bosses (117)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={catKind === opt.id}
                      onClick={() => setCatKind(opt.id)}
                      className={`res-btn min-h-8 px-2.5 py-1 ${
                        catKind === opt.id ? 'res-btn-active' : 'res-btn-ghost'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <PaginationBar
                page={safeCatPage}
                totalPages={catTotalPages}
                totalItems={filteredCatalog.length}
                pageSize={PAGE_SIZE}
                onPageChange={(next) => {
                  setCatPage(next);
                  if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />

              {pagedCatalog.length === 0 ? (
                <div className="res-card p-6 text-center space-y-3">
                  <p className="text-sm text-[var(--ink-secondary)]">
                    No enemies match your current filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCatQuery('');
                      setCatKind('all');
                      setCatRegion('All');
                      setCatSpecies('All');
                      setCatElement('All');
                      setCatLoot('all');
                    }}
                    className="res-btn res-btn-secondary"
                  >
                    Reset Bestiary Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {pagedCatalog.map((entry) => {
                    const singleForm = entry.forms.length === 1 ? entry.forms[0] : null;
                    return (
                      <article key={entry.id} className="res-card p-4 space-y-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-0.5 min-w-0">
                            <h3 className="font-display text-base font-bold text-[var(--ink-primary)]">
                              <SpoilerText text={entry.name} spoilerSafe={spoilerSafe} />
                            </h3>
                            <p className="text-xs text-[var(--ink-muted)]">
                              <SpoilerText
                                text={entry.locations.join(' · ')}
                                spoilerSafe={spoilerSafe}
                              />
                            </p>
                          </div>
                          <span
                            className={`res-badge shrink-0 ${
                              entry.kind === 'boss' ? 'res-badge-gold' : 'res-badge-azure'
                            }`}
                          >
                            {entry.kind === 'boss' ? 'Boss' : 'Enemy'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="res-badge font-mono">{entry.levelDisplay}</span>
                          <span className="res-badge font-mono">HP {entry.hpDisplay}</span>
                          <span className="res-badge">{entry.species}</span>
                          {entry.forms.length > 1 && (
                            <span className="res-badge font-mono">{entry.forms.length} forms</span>
                          )}
                        </div>

                        <div className="space-y-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          <p>
                            <strong className="text-[var(--accent-gold)]">Weaknesses: </strong>
                            {entry.weaknesses}
                          </p>
                          <p>
                            <strong className="text-[var(--ink-primary)]">Resists: </strong>
                            {entry.resists}
                          </p>

                          {singleForm ? (
                            <>
                              <p>
                                <strong className="text-[var(--ink-primary)]">Rewards: </strong>
                                <span className="font-mono">
                                  {singleForm.exp} EXP · {singleForm.gil} Gil
                                </span>
                              </p>
                              <p>
                                <strong className="text-[var(--ink-primary)]">Drop: </strong>
                                <SpoilerText text={singleForm.drop} spoilerSafe={spoilerSafe} />
                                {' · '}
                                <strong className="text-[var(--accent-azure)]">Steal: </strong>
                                <SpoilerText text={singleForm.steal} spoilerSafe={spoilerSafe} />
                              </p>
                              {singleForm.note && (
                                <p className="rounded-lg bg-[var(--surface-elevated)] px-2.5 py-1.5 text-[var(--ink-primary)]">
                                  <SpoilerText text={singleForm.note} spoilerSafe={spoilerSafe} />
                                </p>
                              )}
                            </>
                          ) : (
                            <details className="mt-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] group">
                              <summary className="cursor-pointer list-none px-3 py-2 flex items-center justify-between gap-2 font-semibold text-[var(--ink-primary)]">
                                <span>Per-Form Stats, Locations &amp; Loot ({entry.forms.length})</span>
                                <span className="font-mono text-[11px] text-[var(--accent-azure)] group-open:hidden">
                                  Show +
                                </span>
                                <span className="font-mono text-[11px] text-[var(--accent-azure)] hidden group-open:inline">
                                  Hide −
                                </span>
                              </summary>
                              <div className="border-t border-[var(--border-subtle)] p-2.5 space-y-2">
                                {entry.forms.map((form, idx) => (
                                  <div
                                    key={`${entry.id}-${form.lv}-${form.hp}-${idx}`}
                                    className="rounded-md bg-[var(--surface-card)] border border-[var(--border-subtle)] p-2.5 space-y-1 text-[11px]"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                                      <strong className="text-[var(--ink-primary)]">
                                        <SpoilerText text={form.label} spoilerSafe={spoilerSafe} />
                                      </strong>
                                      <span className="font-mono text-[var(--ink-muted)]">
                                        Lv. {form.lv} · {form.hp} HP · {form.exp} EXP · {form.gil}{' '}
                                        Gil
                                      </span>
                                    </div>
                                    <p className="text-[var(--ink-muted)]">
                                      <strong className="text-[var(--ink-primary)]">Where: </strong>
                                      <SpoilerText
                                        text={form.locations.join(', ')}
                                        spoilerSafe={spoilerSafe}
                                      />
                                    </p>
                                    <p>
                                      <strong className="text-[var(--accent-gold)]">Weak: </strong>
                                      {form.weaknesses}
                                      {form.resists !== 'None' ? ` · Resists: ${form.resists}` : ''}
                                    </p>
                                    <p>
                                      <strong className="text-[var(--ink-primary)]">Drop: </strong>
                                      <SpoilerText text={form.drop} spoilerSafe={spoilerSafe} />
                                      {' · '}
                                      <strong className="text-[var(--accent-azure)]">
                                        Steal:{' '}
                                      </strong>
                                      <SpoilerText text={form.steal} spoilerSafe={spoilerSafe} />
                                    </p>
                                    {form.note && (
                                      <p className="text-[var(--ink-primary)]">
                                        <SpoilerText text={form.note} spoilerSafe={spoilerSafe} />
                                      </p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </details>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              <PaginationBar
                page={safeCatPage}
                totalPages={catTotalPages}
                totalItems={filteredCatalog.length}
                pageSize={PAGE_SIZE}
                onPageChange={(next) => {
                  setCatPage(next);
                  if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </>
          )}
        </section>
      )}

      {/* TAB 3: 129-Item Steal & Drop Index */}
      {subTab === 'loot' && (
        <section
          id="res-bestiary-panel-loot"
          role="tabpanel"
          aria-labelledby="res-bestiary-tab-loot"
          className="space-y-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2
                id="res-steal-drop-heading"
                className="font-display text-xl font-bold text-[var(--ink-primary)]"
              >
                Steal &amp; Drop Index (129 Items)
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Look up any weapon, armor piece, accessory, scroll, battle tool, or recovery item to
                see the exact enemy form and location that drops or carries it.
              </p>
            </div>
            {catalogMod && (
              <span className="font-mono text-xs text-[var(--ink-muted)]">
                {filteredLoot.length} of {catalogMod.STEAL_DROP_INDEX.length} items
              </span>
            )}
          </div>

          {catalogLoading && (
            <div role="status" className="res-card p-6 text-center text-sm text-[var(--ink-muted)]">
              Loading the 129-item Steal &amp; Drop Index…
            </div>
          )}

          {catalogError && (
            <div role="alert" className="res-card p-6 text-center space-y-3">
              <p className="text-sm text-[var(--accent-crimson)]">
                Could not load the Steal &amp; Drop Index right now.
              </p>
              <button
                type="button"
                onClick={ensureCatalogLoaded}
                className="res-btn res-btn-secondary"
              >
                Try Again
              </button>
            </div>
          )}

          {catalogMod && (
            <>
              <div className="res-card p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="res-loot-search" className="sr-only">
                    Search stealable and droppable items
                  </label>
                  <input
                    id="res-loot-search"
                    type="search"
                    value={lootQuery}
                    onChange={(e) => setLootQuery(e.target.value)}
                    placeholder="Search item, enemy, or location (e.g., Ribbon, Vita Cloak, Chef’s Knife, Magicite)…"
                    className="res-input flex-1 min-w-[220px] px-3 py-2"
                  />
                  {hasLootFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setLootQuery('');
                        setLootCategory('All');
                        setLootMethod('all');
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
                  aria-label="Filter items by category"
                >
                  <span className="text-xs font-semibold text-[var(--ink-muted)] mr-1">
                    Category:
                  </span>
                  <button
                    type="button"
                    aria-pressed={lootCategory === 'All'}
                    onClick={() => setLootCategory('All')}
                    className={`res-btn min-h-8 px-2.5 py-1 ${
                      lootCategory === 'All' ? 'res-btn-active' : 'res-btn-ghost'
                    }`}
                  >
                    All (129)
                  </button>
                  {catalogMod.STEAL_DROP_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={lootCategory === cat}
                      onClick={() => setLootCategory(cat)}
                      className={`res-btn min-h-8 px-2.5 py-1 ${
                        lootCategory === cat ? 'res-btn-active' : 'res-btn-ghost'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div
                  className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3"
                  role="group"
                  aria-label="Filter items by steal or drop"
                >
                  <span className="text-xs font-semibold text-[var(--ink-muted)] mr-1">Method:</span>
                  {(
                    [
                      { id: 'all', label: 'Steals & Drops' },
                      { id: 'steal', label: 'Steals Only' },
                      { id: 'drop', label: 'Drops Only' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={lootMethod === opt.id}
                      onClick={() => setLootMethod(opt.id)}
                      className={`res-btn min-h-8 px-2.5 py-1 ${
                        lootMethod === opt.id ? 'res-btn-active' : 'res-btn-ghost'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <PaginationBar
                page={safeLootPage}
                totalPages={lootTotalPages}
                totalItems={filteredLoot.length}
                pageSize={PAGE_SIZE}
                onPageChange={(next) => {
                  setLootPage(next);
                  if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />

              {pagedLoot.length === 0 ? (
                <div className="res-card p-6 text-center space-y-3">
                  <p className="text-sm text-[var(--ink-secondary)]">
                    No steal or drop items match your current filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setLootQuery('');
                      setLootCategory('All');
                      setLootMethod('all');
                    }}
                    className="res-btn res-btn-secondary"
                  >
                    Reset Item Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {pagedLoot.map((loot) => {
                    const visibleSources =
                      lootMethod === 'all'
                        ? loot.sources
                        : loot.sources.filter((s) => s.method === lootMethod);
                    return (
                      <article key={loot.id} className="res-card p-4 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h3 className="font-display text-base font-bold text-[var(--ink-primary)]">
                            <SpoilerText text={loot.item} spoilerSafe={spoilerSafe} />
                          </h3>
                          <span className="res-badge shrink-0">{loot.category}</span>
                        </div>

                        <ul className="space-y-2 text-xs">
                          {visibleSources.map((src, idx) => (
                            <li
                              key={`${loot.id}-${src.enemyId}-${src.enemyLevel}-${src.method}-${idx}`}
                              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-2 space-y-1"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`res-badge ${
                                      src.method === 'steal'
                                        ? 'res-badge-azure'
                                        : 'res-badge-gold'
                                    }`}
                                  >
                                    {src.method === 'steal' ? 'Steal' : 'Drop'}
                                  </span>
                                  <strong className="text-[var(--ink-primary)]">
                                    <SpoilerText text={src.enemyName} spoilerSafe={spoilerSafe} />
                                  </strong>
                                  <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                                    {src.enemyLevel}
                                  </span>
                                </div>
                                <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
                                  {src.rateNote}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] text-[var(--ink-muted)]">
                                  <SpoilerText
                                    text={src.locations.join(', ')}
                                    spoilerSafe={spoilerSafe}
                                  />
                                </span>
                                <button
                                  type="button"
                                  onClick={() => jumpToCatalogEnemy(src.enemyName)}
                                  className="res-btn res-btn-ghost min-h-7 px-2 py-0.5 text-[11px] text-[var(--accent-azure)]"
                                >
                                  View enemy →
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </article>
                    );
                  })}
                </div>
              )}

              <PaginationBar
                page={safeLootPage}
                totalPages={lootTotalPages}
                totalItems={filteredLoot.length}
                pageSize={PAGE_SIZE}
                onPageChange={(next) => {
                  setLootPage(next);
                  if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </>
          )}
        </section>
      )}
    </div>
  );
}

export default BestiaryFarmingView;
