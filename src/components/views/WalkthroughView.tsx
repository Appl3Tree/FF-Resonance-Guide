import { useEffect, useMemo, useState } from 'react';
import type { GuideMode, StopEncounterGroup, WalkthroughStop } from '../../types/guide';
import type { WakeLockController } from '../../hooks/useGuideProgress';
import { WALKTHROUGH_STOPS } from '../../data/walkthroughData';
import { TRACKABLE_BY_ID } from '../../data/trackables';
import { isTrackableInGuideMode } from '../../lib/progressAndGate';
import { formatSpoilerText } from '../../lib/spoilerText';
import { SpoilerText } from '../ui/SpoilerText';

type CatalogModule = typeof import('../../data/fullBestiaryCatalog');

let cachedCatalogModule: CatalogModule | null = null;
let pendingCatalogPromise: Promise<CatalogModule> | null = null;

function loadBestiaryCatalogModule(): Promise<CatalogModule> {
  if (cachedCatalogModule) return Promise.resolve(cachedCatalogModule);
  if (!pendingCatalogPromise) {
    pendingCatalogPromise = import('../../data/fullBestiaryCatalog')
      .then((mod) => {
        cachedCatalogModule = mod;
        return mod;
      })
      .catch((err) => {
        pendingCatalogPromise = null;
        throw err;
      });
  }
  return pendingCatalogPromise;
}

function InlineAreaEnemiesDrawer({
  stopId,
  spoilerSafe,
}: {
  stopId: string;
  spoilerSafe: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [groups, setGroups] = useState<StopEncounterGroup[] | null>(null);

  const ensureLoaded = () => {
    if (cachedCatalogModule) {
      setGroups(cachedCatalogModule.getStopEncounterGroups(stopId));
      setLoadFailed(false);
      return;
    }
    setLoading(true);
    setLoadFailed(false);
    loadBestiaryCatalogModule()
      .then((mod) => {
        setGroups(mod.getStopEncounterGroups(stopId));
        setLoading(false);
      })
      .catch(() => {
        setLoadFailed(true);
        setLoading(false);
      });
  };

  const totalCount = useMemo(() => {
    if (!groups) return null;
    const distinctIds = new Set<string>();
    for (const g of groups) {
      for (const foe of g.enemies) distinctIds.add(foe.enemyId);
    }
    return distinctIds.size;
  }, [groups]);

  return (
    <div className="space-y-2.5">
      <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
        Enemies in This Area
      </h3>
      <details
        className="res-card group"
        open={open}
        onToggle={(e) => {
          const isOpen = e.currentTarget.open;
          setOpen(isOpen);
          if (isOpen && !groups && !loading) {
            ensureLoaded();
          }
        }}
      >
        <summary className="cursor-pointer list-none px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-[var(--ink-primary)]">
              Field Enemies, Weaknesses &amp; Loot
            </span>
            {totalCount !== null && (
              <span className="res-badge font-mono">
                {totalCount} {totalCount === 1 ? 'enemy' : 'enemies'}
              </span>
            )}
          </div>
          <span className="font-mono text-xs text-[var(--ink-muted)] group-open:hidden">
            Show +
          </span>
          <span className="font-mono text-xs text-[var(--accent-azure)] hidden group-open:inline">
            Hide −
          </span>
        </summary>

        {open && (
          <div className="border-t border-[var(--border-subtle)] p-4 space-y-4">
            {loading && (
              <p role="status" className="text-xs text-[var(--ink-muted)]">
                Loading enemy list for this stop…
              </p>
            )}
            {loadFailed && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--accent-crimson)]"
              >
                <span>Could not load the enemy list right now.</span>
                <button
                  type="button"
                  onClick={ensureLoaded}
                  className="res-btn res-btn-secondary min-h-8 px-2.5 py-1"
                >
                  Try Again
                </button>
              </div>
            )}
            {groups && groups.length > 0 && (
              <div className="space-y-4">
                {groups.map((group) => (
                  <div key={group.area} className="space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
                        <SpoilerText text={group.area} spoilerSafe={spoilerSafe} />
                      </h4>
                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                        {group.enemies.length}{' '}
                        {group.enemies.length === 1 ? 'enemy' : 'enemies'}
                      </span>
                    </div>
                    {group.isOverworld && (
                      <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                        World map pool: these enemies appear across different parts of this region’s
                        overworld, so you may only see some of them along the main road.
                      </p>
                    )}
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[480px] text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-muted)]">
                            <th className="py-2 pr-3 font-semibold">Enemy</th>
                            <th className="py-2 px-2 font-semibold whitespace-nowrap">Lv / HP</th>
                            <th className="py-2 px-2 font-semibold">Weak / Resists</th>
                            <th className="py-2 pl-2 font-semibold">Drops &amp; Steals</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                          {group.enemies.map((foe, idx) => {
                            const showFormLabel =
                              foe.formLabel && foe.formLabel !== `Lv. ${foe.lv}`;
                            return (
                              <tr key={`${foe.enemyId}-${foe.lv}-${foe.hp}-${idx}`}>
                                <td className="py-2 pr-3 align-top font-medium text-[var(--ink-primary)]">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <SpoilerText text={foe.name} spoilerSafe={spoilerSafe} />
                                    {foe.kind === 'boss' && (
                                      <span className="res-badge res-badge-gold">Boss</span>
                                    )}
                                  </div>
                                  <p className="text-[11px] font-normal text-[var(--ink-muted)]">
                                    {foe.species}
                                    {showFormLabel ? (
                                      <>
                                        {' · '}
                                        <SpoilerText
                                          text={foe.formLabel}
                                          spoilerSafe={spoilerSafe}
                                        />
                                      </>
                                    ) : null}
                                    {foe.note ? (
                                      <>
                                        {' · '}
                                        <SpoilerText text={foe.note} spoilerSafe={spoilerSafe} />
                                      </>
                                    ) : null}
                                  </p>
                                </td>
                                <td className="py-2 px-2 align-top font-mono whitespace-nowrap text-[var(--ink-secondary)]">
                                  Lv. {foe.lv}
                                  <br />
                                  <span className="text-[11px] text-[var(--ink-muted)]">
                                    {foe.hp} HP
                                  </span>
                                </td>
                                <td className="py-2 px-2 align-top text-[var(--ink-secondary)]">
                                  <p>
                                    <strong className="text-[var(--accent-gold)]">Weak: </strong>
                                    {foe.weaknesses}
                                  </p>
                                  {foe.resists !== 'None' && (
                                    <p className="text-[11px] text-[var(--ink-muted)]">
                                      Resists: {foe.resists}
                                    </p>
                                  )}
                                </td>
                                <td className="py-2 pl-2 align-top text-[var(--ink-secondary)]">
                                  {foe.drop === 'None' && foe.steal === 'None' ? (
                                    <span className="text-[var(--ink-muted)]">None</span>
                                  ) : (
                                    <>
                                      {foe.drop !== 'None' && (
                                        <p>
                                          <strong className="text-[var(--ink-primary)]">
                                            Drop:{' '}
                                          </strong>
                                          <SpoilerText text={foe.drop} spoilerSafe={spoilerSafe} />
                                        </p>
                                      )}
                                      {foe.steal !== 'None' && (
                                        <p>
                                          <strong className="text-[var(--accent-azure)]">
                                            Steal:{' '}
                                          </strong>
                                          <SpoilerText text={foe.steal} spoilerSafe={spoilerSafe} />
                                        </p>
                                      )}
                                    </>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </details>
    </div>
  );
}

const AIRSHIP_ONLY_CUTOFF_STOPS: Record<string, true> = {
  'wt-14-ch6b-miasma-sanctissimus': true,
  'wt-16-ch7b-wandering-lands': true,
};

export interface WalkthroughJumpTarget {
  stopId: string;
  seq: number;
}

export interface WalkthroughViewProps {
  checked: Record<string, boolean>;
  onToggle: (id: string) => void;
  guideMode: GuideMode;
  onGuideModeChange: (mode: GuideMode) => void;
  spoilerSafe: boolean;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  wakeLock: WakeLockController;
  activeStopId: string;
  onSelectStop: (stopId: string) => void;
  jumpTarget?: WalkthroughJumpTarget | null;
}

const PLAYSTYLE_OPTIONS: { id: GuideMode; label: string; hint: string }[] = [
  {
    id: 'story',
    label: 'Story / Casual',
    hint: 'Focuses on the main story path, boss tactics, and permanent missable warnings.',
  },
  {
    id: 'platinum',
    label: 'Platinum / Achievements',
    hint: 'Adds every optional quest, collectible, boss fight, and upgrade needed for all 40 trophies.',
  },
  {
    id: 'true100',
    label: 'True 100%',
    hint: 'Adds every time-limited shop item, optional world collectible, minigame, and postgame mastery challenge.',
  },
];

const CHAPTER_TABS: { value: number | 'all'; label: string }[] = [
  { value: 'all', label: 'All 20 Stops' },
  { value: 0, label: 'Prologue' },
  { value: 1, label: 'Ch. 1' },
  { value: 2, label: 'Ch. 2' },
  { value: 3, label: 'Ch. 3' },
  { value: 4, label: 'Ch. 4' },
  { value: 5, label: 'Ch. 5' },
  { value: 6, label: 'Ch. 6' },
  { value: 7, label: 'Ch. 7' },
  { value: 8, label: 'Ch. 8' },
  { value: 9, label: 'Postgame' },
];

export function WalkthroughView({
  checked,
  onToggle,
  guideMode,
  onGuideModeChange,
  spoilerSafe,
  focusMode,
  onToggleFocusMode,
  wakeLock,
  activeStopId,
  onSelectStop,
  jumpTarget,
}: WalkthroughViewProps) {
  const activeStop = useMemo(
    () => WALKTHROUGH_STOPS.find((stop) => stop.id === activeStopId) ?? WALKTHROUGH_STOPS[0],
    [activeStopId],
  );
  const [selectedChapter, setSelectedChapter] = useState<number | 'all'>(
    () => activeStop.chapterNumber,
  );
  const [pendingScrollId, setPendingScrollId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedChapter((prev) => (prev === 'all' ? 'all' : activeStop.chapterNumber));
  }, [activeStop.chapterNumber]);

  const modeStops = useMemo(() => {
    if (guideMode === 'story') {
      return WALKTHROUGH_STOPS.filter((stop) => stop.chapterNumber <= 8);
    }
    if (guideMode === 'platinum') {
      return WALKTHROUGH_STOPS.filter((stop) => stop.id !== 'wt-20-postgame-champion');
    }
    return WALKTHROUGH_STOPS;
  }, [guideMode]);

  const visibleChapterTabs = useMemo(
    () =>
      CHAPTER_TABS.filter((tab) => !(guideMode === 'story' && tab.value === 9)).map((tab) =>
        tab.value === 'all' ? { ...tab, label: `All ${modeStops.length} Stops` } : tab,
      ),
    [guideMode, modeStops.length],
  );

  useEffect(() => {
    if (guideMode === 'story' && selectedChapter === 9) {
      setSelectedChapter(8);
    }
  }, [guideMode, selectedChapter]);

  useEffect(() => {
    if (!jumpTarget) return;
    const target =
      WALKTHROUGH_STOPS.find((stop) => stop.id === jumpTarget.stopId) ?? WALKTHROUGH_STOPS[0];
    if (target.id === 'wt-20-postgame-champion' && guideMode !== 'true100') {
      onGuideModeChange('true100');
    } else if (target.chapterNumber === 9 && guideMode === 'story') {
      onGuideModeChange('platinum');
    }
    setSelectedChapter((prev) => (prev === 'all' ? 'all' : target.chapterNumber));
    setPendingScrollId(target.id);
  }, [jumpTarget, guideMode, onGuideModeChange]);

  useEffect(() => {
    if (!pendingScrollId) return;
    const frameId = window.requestAnimationFrame(() => {
      const element = document.getElementById(pendingScrollId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      setPendingScrollId(null);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [pendingScrollId, selectedChapter, guideMode]);

  const activeIndex = useMemo(() => {
    const idx = modeStops.findIndex((stop) => stop.id === activeStop.id);
    return idx >= 0 ? idx : modeStops.length - 1;
  }, [modeStops, activeStop.id]);
  const prevStop = activeIndex > 0 ? modeStops[activeIndex - 1] : null;
  const nextStop =
    activeIndex >= 0 && activeIndex < modeStops.length - 1 ? modeStops[activeIndex + 1] : null;

  const visibleStops = useMemo(() => {
    if (selectedChapter === 'all') return modeStops;
    return modeStops.filter((stop) => stop.chapterNumber === selectedChapter);
  }, [modeStops, selectedChapter]);

  const chapterCompletion = useMemo(() => {
    const counts = new Map<number, { done: number; total: number }>();
    for (const stop of modeStops) {
      const entry = counts.get(stop.chapterNumber) ?? { done: 0, total: 0 };
      entry.total += 1;
      if (checked[stop.trackableId]) entry.done += 1;
      counts.set(stop.chapterNumber, entry);
    }
    return counts;
  }, [modeStops, checked]);

  const activePlaystyle =
    PLAYSTYLE_OPTIONS.find((option) => option.id === guideMode) ?? PLAYSTYLE_OPTIONS[1];

  const stepToStop = (stop: WalkthroughStop | null) => {
    if (!stop) return;
    onSelectStop(stop.id);
    if (selectedChapter !== 'all' && selectedChapter !== stop.chapterNumber) {
      setSelectedChapter(stop.chapterNumber);
    }
    setPendingScrollId(stop.id);
  };

  return (
    <div className="space-y-6">
      {/* Compact Companion Strip */}
      <section className="res-card p-4 space-y-3.5" aria-label="Walkthrough companion controls">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Playstyle">
              {PLAYSTYLE_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={guideMode === option.id}
                  onClick={() => onGuideModeChange(option.id)}
                  className={`res-btn ${
                    guideMode === option.id ? 'res-btn-active' : 'res-btn-secondary'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-[var(--ink-muted)]">{activePlaystyle.hint}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={focusMode}
              onClick={onToggleFocusMode}
              className={`res-btn ${focusMode ? 'res-btn-active' : 'res-btn-secondary'}`}
            >
              {focusMode ? 'Focus Mode: On' : 'Focus Mode'}
            </button>
            {wakeLock.supported && (
              <button
                type="button"
                aria-pressed={wakeLock.enabled}
                onClick={wakeLock.toggle}
                className={`res-btn ${wakeLock.enabled ? 'res-btn-active' : 'res-btn-secondary'}`}
              >
                {wakeLock.active
                  ? 'Screen Awake: On'
                  : wakeLock.enabled
                    ? 'Screen Awake: Waiting'
                    : 'Keep Screen Awake'}
              </button>
            )}
          </div>
        </div>

        {wakeLock.statusMessage && (
          <p role="status" className="text-xs text-[var(--accent-gold)]">
            {wakeLock.statusMessage}
          </p>
        )}

        {/* Chapter Filter Bar */}
        <div
          className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3"
          role="group"
          aria-label="Filter walkthrough by chapter"
        >
          {visibleChapterTabs.map((tab) => {
            const isSelected = selectedChapter === tab.value;
            const stats =
              typeof tab.value === 'number' ? chapterCompletion.get(tab.value) : undefined;
            const isChapterDone = stats ? stats.done === stats.total && stats.total > 0 : false;
            return (
              <button
                key={String(tab.value)}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedChapter(tab.value)}
                className={`res-btn min-h-8 px-2.5 py-1 ${
                  isSelected ? 'res-btn-active' : 'res-btn-ghost'
                }`}
              >
                <span>{tab.label}</span>
                {isChapterDone && (
                  <span className="font-mono text-[11px] text-[var(--accent-emerald)]" aria-label="completed">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Stop-by-Stop Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
              Current Bookmark · Stop {activeStop.order} of {WALKTHROUGH_STOPS.length}
            </p>
            <p className="text-sm font-semibold text-[var(--ink-primary)] truncate">
              <SpoilerText text={activeStop.title} spoilerSafe={spoilerSafe} />
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!prevStop}
              onClick={() => stepToStop(prevStop)}
              className="res-btn res-btn-secondary"
            >
              Previous Stop
            </button>
            <button
              type="button"
              disabled={!nextStop}
              onClick={() => stepToStop(nextStop)}
              className="res-btn res-btn-primary"
            >
              Next Stop
            </button>
          </div>
        </div>
      </section>

      {/* Walkthrough Stop Cards */}
      <div className="space-y-6">
        {visibleStops.map((stop) => {
          const isStopDone = Boolean(checked[stop.trackableId]);
          const isBookmarked = stop.id === activeStop.id;
          const isCh5MixedCutoff = stop.id === 'wt-12-ch5b-ruins-library-tower';
          const hideAirshipOnlyCutoff =
            guideMode !== 'true100' && Boolean(AIRSHIP_ONLY_CUTOFF_STOPS[stop.id]);
          const downgradeCh5Cutoff = guideMode !== 'true100' && isCh5MixedCutoff;
          const showRedCutoff =
            Boolean(stop.hasPermanentCutoff) && !hideAirshipOnlyCutoff && !downgradeCh5Cutoff;
          const cutoffItems = (stop.cutoffChecklistIds ?? []).filter((id) => {
            const item = TRACKABLE_BY_ID[id];
            return Boolean(item) && isTrackableInGuideMode(item, guideMode);
          });
          const extraChecklistItems = stop.relatedTrackableIds.filter((id) => {
            if (id === stop.trackableId) return false;
            const item = TRACKABLE_BY_ID[id];
            return Boolean(item) && isTrackableInGuideMode(item, guideMode);
          });
          const extraDoneCount = extraChecklistItems.filter((id) => Boolean(checked[id])).length;

          return (
            <article
              key={stop.id}
              id={stop.id}
              className={`scroll-mt-20 p-5 sm:p-6 space-y-5 ${
                isBookmarked ? 'res-moment-card' : 'res-card'
              }`}
            >
              {/* Stop Header */}
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <label className="-m-1.5 p-1.5 mt-0 flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={isStopDone}
                      onChange={() => onToggle(stop.trackableId)}
                      aria-label={`Mark ${formatSpoilerText(stop.title, spoilerSafe)} complete`}
                      className="h-5 w-5 rounded border-[var(--border-strong)] accent-[var(--accent-azure)] cursor-pointer"
                    />
                  </label>
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-azure)]">
                        Stop {stop.order} · {stop.chapter}
                      </span>
                      <span className="text-xs text-[var(--ink-muted)]">
                        · <SpoilerText text={stop.region} spoilerSafe={spoilerSafe} />
                      </span>
                      <span className="res-badge">Rec. {stop.recommendedLevel}</span>
                      {showRedCutoff && (
                        <span className="res-badge res-badge-crimson">Permanent Cutoff</span>
                      )}
                      {downgradeCh5Cutoff && (
                        <span className="res-badge res-badge-gold">Lock-In Warning</span>
                      )}
                      {isStopDone && (
                        <span className="res-badge res-badge-emerald">Completed</span>
                      )}
                    </div>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--ink-primary)]">
                      <SpoilerText text={stop.title} spoilerSafe={spoilerSafe} />
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  aria-pressed={isBookmarked}
                  onClick={() => onSelectStop(stop.id)}
                  className={`res-btn shrink-0 ${
                    isBookmarked ? 'res-btn-active' : 'res-btn-secondary'
                  }`}
                >
                  {isBookmarked ? 'Bookmarked Here' : 'Bookmark Here'}
                </button>
              </header>

              {/* Permanent Cutoff Alert Card */}
              {showRedCutoff && (
                <div className="res-cutoff-card p-4 space-y-3">
                  <div className="space-y-1">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent-crimson)]">
                      Before You Leave
                    </p>
                    {stop.cutoffTitle && (
                      <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                        <SpoilerText text={stop.cutoffTitle} spoilerSafe={spoilerSafe} />
                      </h3>
                    )}
                    {stop.cutoffDetail && (
                      <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                        <SpoilerText text={stop.cutoffDetail} spoilerSafe={spoilerSafe} />
                      </p>
                    )}
                  </div>
                  {cutoffItems.length > 0 && (
                    <div className="space-y-1.5 border-t border-[var(--accent-crimson-border)] pt-2.5">
                      {cutoffItems.map((id) => {
                        const item = TRACKABLE_BY_ID[id];
                        if (!item) return null;
                        const itemDone = Boolean(checked[id]);
                        const inputId = `res-cutoff-${stop.id}-${id}`;
                        return (
                          <div
                            key={id}
                            className="flex items-start gap-2.5 rounded-lg bg-[var(--surface-card)]/80 px-3 py-2"
                          >
                            <label
                              htmlFor={inputId}
                              className="-m-1.5 p-1.5 flex items-center cursor-pointer shrink-0"
                            >
                              <input
                                id={inputId}
                                type="checkbox"
                                checked={itemDone}
                                onChange={() => onToggle(id)}
                                aria-label={formatSpoilerText(item.label, spoilerSafe)}
                                className="mt-0.5 h-4 w-4 rounded accent-[var(--accent-crimson)] cursor-pointer shrink-0"
                              />
                            </label>
                            <span
                              className={`text-xs font-medium ${
                                itemDone
                                  ? 'line-through text-[var(--ink-muted)]'
                                  : 'text-[var(--ink-primary)]'
                              }`}
                            >
                              <SpoilerText text={item.label} spoilerSafe={spoilerSafe} />
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Downgraded Ch. 5 Lock-In Warning for Story & Platinum Playstyles */}
              {downgradeCh5Cutoff && (
                <div className="res-callout-gold p-4 space-y-1.5">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent-gold)]">
                    Unwarned Lock-In Warning
                  </p>
                  <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                    Tower of Mysidia Lock-In Before Tellus
                  </h3>
                  <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                    <SpoilerText
                      text="Make a SEPARATE manual save before fighting [[SPOILER:8th Hero|Archwitch Fina]] atop Tower of Mysidia: once she falls, Save Point Teleport and the elevator lock until Tellus is beaten! (Chapter 5 Airship shop stock is optional for True 100% collectors only.)"
                      spoilerSafe={spoilerSafe}
                    />
                  </p>
                </div>
              )}

              {/* First-Time Mechanic Introductions (Rendered ONLY on unlock stops) */}
              {stop.newMechanics && stop.newMechanics.length > 0 && (
                <div className="res-callout-azure p-4 space-y-2.5">
                  <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--accent-azure)]">
                    New Systems Explained
                  </h3>
                  <dl className="space-y-2.5">
                    {stop.newMechanics.map((mechanic) => (
                      <div key={mechanic.title} className="space-y-0.5">
                        <dt className="text-sm font-semibold text-[var(--ink-primary)]">
                          <SpoilerText text={mechanic.title} spoilerSafe={spoilerSafe} />
                        </dt>
                        <dd className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                          <SpoilerText text={mechanic.summary} spoilerSafe={spoilerSafe} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {/* Step-by-Step Objectives */}
              <div className="space-y-2.5">
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  Step-by-Step Route
                </h3>
                <ol className="space-y-2.5 list-decimal pl-5 text-[var(--ink-primary)] marker:font-mono marker:font-semibold marker:text-[var(--accent-azure)]">
                  {stop.objectives.map((objective, idx) => (
                    <li key={idx} className="leading-relaxed pl-1">
                      <SpoilerText text={objective} spoilerSafe={spoilerSafe} />
                    </li>
                  ))}
                </ol>
              </div>

              {/* Helpful Tips */}
              {stop.tips.length > 0 && (
                <div className="rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-4 space-y-2">
                  <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    Helpful Tips
                  </h3>
                  <ul className="space-y-1.5 list-disc pl-5 text-[var(--ink-secondary)]">
                    {stop.tips.map((tip, idx) => (
                      <li key={idx} className="leading-relaxed">
                        <SpoilerText text={tip} spoilerSafe={spoilerSafe} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Permanent Stat-Boost Dialogue Choice */}
              {stop.statChoice && (
                <div className="res-callout-gold p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--accent-gold)]">
                      Permanent Stat Choice —{' '}
                      <SpoilerText text={stop.statChoice.hero} spoilerSafe={spoilerSafe} />
                    </h3>
                    <span className="res-badge res-badge-gold">
                      <SpoilerText text={stop.statChoice.location} spoilerSafe={spoilerSafe} />
                    </span>
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {stop.statChoice.options.map((opt, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--ink-primary)]"
                      >
                        <SpoilerText text={opt} spoilerSafe={spoilerSafe} />
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                    <strong className="text-[var(--ink-primary)]">Recommendation: </strong>
                    <SpoilerText text={stop.statChoice.recommendation} spoilerSafe={spoilerSafe} />
                  </p>
                </div>
              )}

              {/* Inline Collapsible Boss Guides */}
              {stop.inlineBosses.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    Boss Guides in This Stop ({stop.inlineBosses.length})
                  </h3>
                  <div className="space-y-2.5">
                    {stop.inlineBosses.map((boss) => (
                      <details key={boss.name} className="res-moment-card group">
                        <summary className="cursor-pointer list-none px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[var(--ink-primary)]">
                              {formatSpoilerText(boss.name, spoilerSafe)}
                            </span>
                            <span className="res-badge font-mono">{boss.level}</span>
                            {boss.hp && <span className="res-badge font-mono">HP {boss.hp}</span>}
                            {boss.stagger && (
                              <span className="res-badge font-mono">Stagger {boss.stagger}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="res-badge res-badge-gold">
                              Weak: {formatSpoilerText(boss.weaknesses, spoilerSafe)}
                            </span>
                            <span className="font-mono text-xs text-[var(--ink-muted)] group-open:hidden">
                              Show +
                            </span>
                            <span className="font-mono text-xs text-[var(--accent-azure)] hidden group-open:inline">
                              Hide −
                            </span>
                          </div>
                        </summary>
                        <div className="border-t border-[var(--border-subtle)] px-4 py-3 space-y-2 text-sm text-[var(--ink-secondary)]">
                          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
                            <p>
                              <strong className="text-[var(--ink-primary)]">Weaknesses: </strong>
                              <SpoilerText text={boss.weaknesses} spoilerSafe={spoilerSafe} />
                            </p>
                            {boss.resists && (
                              <p>
                                <strong className="text-[var(--ink-primary)]">Resists: </strong>
                                <SpoilerText text={boss.resists} spoilerSafe={spoilerSafe} />
                              </p>
                            )}
                            {boss.dropsOrSteal && (
                              <p>
                                <strong className="text-[var(--ink-primary)]">Drops / Steal: </strong>
                                <SpoilerText text={boss.dropsOrSteal} spoilerSafe={spoilerSafe} />
                              </p>
                            )}
                          </div>
                          <p className="leading-relaxed text-[var(--ink-primary)]">
                            <strong className="text-[var(--accent-azure)]">Tactics: </strong>
                            <SpoilerText text={boss.tactics} spoilerSafe={spoilerSafe} />
                          </p>
                        </div>
                      </details>
                    ))}
                  </div>
                </div>
              )}

              {/* Inline Collapsible Area Enemies & Loot (Lazy-Loaded) */}
              <InlineAreaEnemiesDrawer stopId={stop.id} spoilerSafe={spoilerSafe} />

              {/* Inline Collapsible Shop Tables */}
              {stop.inlineShops && stop.inlineShops.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    Shops Along This Stop ({stop.inlineShops.length})
                  </h3>
                  <div className="space-y-2.5">
                    {stop.inlineShops.map((shop) => {
                      const hasMissableGear = shop.items.some((entry) => entry.missableChapter);
                      return (
                        <details key={`${shop.shopName}-${shop.location}`} className="res-card group">
                          <summary className="cursor-pointer list-none px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-[var(--ink-primary)]">
                                {formatSpoilerText(shop.shopName, spoilerSafe)}
                              </span>
                              <span className="text-xs text-[var(--ink-muted)]">
                                · {formatSpoilerText(shop.location, spoilerSafe)}
                              </span>
                              {hasMissableGear && (
                                <span className="res-badge res-badge-crimson">
                                  One-Chapter Only
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-xs text-[var(--ink-muted)]">
                              {shop.items.length} items
                            </span>
                          </summary>
                          <div className="border-t border-[var(--border-subtle)] p-4 space-y-3">
                            {shop.warning && (
                              <p
                                className={`p-3 text-xs leading-relaxed ${
                                  hasMissableGear
                                    ? 'res-callout-crimson text-[var(--ink-primary)]'
                                    : 'res-callout-gold text-[var(--ink-primary)]'
                                }`}
                              >
                                <SpoilerText text={shop.warning} spoilerSafe={spoilerSafe} />
                              </p>
                            )}
                            <div className="overflow-x-auto">
                              <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                  <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-muted)]">
                                    <th className="py-2 pr-3 font-semibold">Item</th>
                                    <th className="py-2 px-3 font-semibold whitespace-nowrap">
                                      Price
                                    </th>
                                    <th className="py-2 pl-3 font-semibold">Notes</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--border-subtle)]">
                                  {shop.items.map((entry) => (
                                    <tr key={`${entry.item}-${entry.price}`}>
                                      <td className="py-2 pr-3 font-medium text-[var(--ink-primary)]">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <SpoilerText
                                            text={entry.item}
                                            spoilerSafe={spoilerSafe}
                                          />
                                          {entry.missableChapter && (
                                            <span className="res-badge res-badge-crimson">
                                              One-Chapter Only
                                            </span>
                                          )}
                                        </div>
                                      </td>
                                      <td className="py-2 px-3 font-mono whitespace-nowrap text-[var(--accent-gold)]">
                                        {entry.price}
                                      </td>
                                      <td className="py-2 pl-3 text-[var(--ink-secondary)]">
                                        {entry.note ? (
                                          <SpoilerText
                                            text={entry.note}
                                            spoilerSafe={spoilerSafe}
                                          />
                                        ) : (
                                          '—'
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </details>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Related Checklist Items */}
              {extraChecklistItems.length > 0 && (
                <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                      Checklist Items in This Stop
                    </h3>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      {extraDoneCount} / {extraChecklistItems.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {extraChecklistItems.map((id) => {
                      const item = TRACKABLE_BY_ID[id];
                      if (!item) return null;
                      const itemDone = Boolean(checked[id]);
                      const isMissable = item.tags.includes('permanent-missable');
                      const isOptionalOnly =
                        item.tags.includes('optional-mastery') && !item.tags.includes('trophy');
                      const inputId = `res-extra-${stop.id}-${id}`;
                      return (
                        <div
                          key={id}
                          className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-2.5 hover:border-[var(--border-strong)] transition-colors"
                        >
                          <label
                            htmlFor={inputId}
                            className="-m-1.5 p-1.5 flex items-center cursor-pointer shrink-0"
                          >
                            <input
                              id={inputId}
                              type="checkbox"
                              checked={itemDone}
                              onChange={() => onToggle(id)}
                              aria-label={formatSpoilerText(item.label, spoilerSafe)}
                              className="mt-0.5 h-4 w-4 rounded accent-[var(--accent-azure)] cursor-pointer shrink-0"
                            />
                          </label>
                          <div className="min-w-0 flex-1 space-y-1">
                            <p
                              className={`text-xs font-medium leading-snug ${
                                itemDone
                                  ? 'line-through text-[var(--ink-muted)]'
                                  : 'text-[var(--ink-primary)]'
                              }`}
                            >
                              <SpoilerText text={item.label} spoilerSafe={spoilerSafe} />
                            </p>
                            {(isMissable || isOptionalOnly) && (
                              <div className="flex flex-wrap gap-1">
                                {isMissable && (
                                  <span className="res-badge res-badge-crimson">Missable</span>
                                )}
                                {isOptionalOnly && (
                                  <span className="res-badge">True 100%</span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Bottom Stop-by-Stop Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          disabled={!prevStop}
          onClick={() => stepToStop(prevStop)}
          className="res-btn res-btn-secondary"
        >
          {prevStop ? `← Stop ${prevStop.order}: ${prevStop.chapter}` : '← Start of Guide'}
        </button>
        <button
          type="button"
          disabled={!nextStop}
          onClick={() => stepToStop(nextStop)}
          className="res-btn res-btn-primary"
        >
          {nextStop ? `Stop ${nextStop.order}: ${nextStop.chapter} →` : 'End of Guide →'}
        </button>
      </div>
    </div>
  );
}

export default WalkthroughView;
