import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BestiarySubTab, GuideMode, SyncStatus, ViewId } from './types/guide';
import { GUIDE_SUBTITLE, GUIDE_TITLE, HUB_URL, NAV_VIEWS } from './data/guideMeta';
import { WALKTHROUGH_STOPS } from './data/walkthroughData';
import { useGuideProgress, useWakeLock } from './hooks/useGuideProgress';
import { computeCutoffGates, computeProgress } from './lib/progressAndGate';
import { formatSpoilerText } from './lib/spoilerText';
import { ResonanceCrystalCrest } from './components/svg/ResonanceCrystalCrest';
import { AuthSyncModal } from './components/ui/AuthSyncModal';
import { CommandPalette } from './components/ui/CommandPalette';
import { SyncConflictModal } from './components/ui/SyncConflictModal';
import { WalkthroughView, type WalkthroughJumpTarget } from './components/views/WalkthroughView';

const PLAYSTYLE_LABELS: Record<GuideMode, string> = {
  story: 'Story / Casual',
  platinum: 'Platinum / Achievements',
  true100: 'True 100%',
};

const VisionsPartyView = lazy(() => import('./components/views/VisionsPartyView'));
const QuestsWorldView = lazy(() => import('./components/views/QuestsWorldView'));
const ArmsGearView = lazy(() => import('./components/views/ArmsGearView'));
const BestiaryFarmingView = lazy(() => import('./components/views/BestiaryFarmingView'));
const TrophiesBackupView = lazy(() => import('./components/views/TrophiesBackupView'));

const VALID_VIEW_IDS = new Set<ViewId>(NAV_VIEWS.map((item) => item.id));
const VALID_STOP_IDS = new Set<string>(WALKTHROUGH_STOPS.map((stop) => stop.id));

function parseLocationHash(): { view: ViewId; stopId?: string } {
  if (typeof window === 'undefined') return { view: 'walkthrough' };
  const raw = window.location.hash.replace(/^#/, '').trim();
  if (VALID_VIEW_IDS.has(raw as ViewId)) {
    return { view: raw as ViewId };
  }
  if (VALID_STOP_IDS.has(raw)) {
    return { view: 'walkthrough', stopId: raw };
  }
  return { view: 'walkthrough' };
}

function getSyncButtonLabel(
  syncStatus: SyncStatus,
  isFirebaseConfigured: boolean,
  isSignedIn: boolean,
): string {
  if (!isFirebaseConfigured) return 'Device Save';
  if (!isSignedIn) return 'Cloud Sync';
  if (syncStatus === 'loading') return 'Loading…';
  if (syncStatus === 'syncing') return 'Syncing…';
  if (syncStatus === 'synced') return 'Synced';
  if (syncStatus === 'conflict') return 'Choose Save';
  if (syncStatus === 'error') return 'Sync Retry';
  return 'Cloud Sync';
}

export default function App() {
  const {
    state,
    user,
    syncStatus,
    syncError,
    conflict,
    isFirebaseConfigured,
    toggleItem,
    setNotes,
    setTheme,
    setPlatformMode,
    setGuideMode,
    setSpoilerSafe,
    setLastVisitedStop,
    exportBackup,
    importBackup,
    resetProgress,
    resolveConflict,
    forcePushCloud,
    flushAndSignOut,
    ensureAuthSubscribed,
  } = useGuideProgress();

  const wakeLock = useWakeLock();

  const initialRoute = useMemo(() => parseLocationHash(), []);
  const [activeView, setActiveView] = useState<ViewId>(initialRoute.view);
  const [jumpTarget, setJumpTarget] = useState<WalkthroughJumpTarget | null>(() =>
    initialRoute.stopId ? { stopId: initialRoute.stopId, seq: 1 } : null,
  );
  const [viewQuery, setViewQuery] = useState<{
    view: ViewId;
    query: string;
    bestiaryTab?: BestiarySubTab;
    seq: number;
  } | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [conflictDismissed, setConflictDismissed] = useState(false);

  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const drawerCloseBtnRef = useRef<HTMLButtonElement>(null);
  const railRef = useRef<HTMLElement>(null);
  const wasMobileNavOpenRef = useRef(false);

  const showConflictModal = Boolean(conflict) && !conflictDismissed;
  const overlayModalOpenRef = useRef(false);
  overlayModalOpenRef.current = searchOpen || authModalOpen || showConflictModal;

  const handleCloseSearch = useCallback(() => setSearchOpen(false), []);
  const handleCloseAuthModal = useCallback(() => setAuthModalOpen(false), []);
  const handleDismissConflict = useCallback(() => setConflictDismissed(true), []);

  useEffect(() => {
    if (conflict) setConflictDismissed(false);
  }, [conflict]);

  useEffect(() => {
    if (initialRoute.stopId) {
      setLastVisitedStop(initialRoute.stopId);
    }
  }, [initialRoute.stopId, setLastVisitedStop]);

  useEffect(() => {
    const syncFromLocation = () => {
      const parsed = parseLocationHash();
      setActiveView(parsed.view);
      setMobileNavOpen(false);
      setViewQuery(null);
      if (parsed.stopId) {
        setLastVisitedStop(parsed.stopId);
        setJumpTarget((prev) => ({ stopId: parsed.stopId!, seq: (prev?.seq ?? 0) + 1 }));
      } else {
        setJumpTarget(null);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, [setLastVisitedStop]);

  // Auto-close mobile drawer when crossing to desktop layout unless Focus Mode is active
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches && !focusMode) setMobileNavOpen(false);
    };
    if (mq.matches && !focusMode) setMobileNavOpen(false);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [focusMode]);

  // Drawer focus move on open, Tab/Shift+Tab trap while open, and focus restore on close
  useEffect(() => {
    if (mobileNavOpen) {
      wasMobileNavOpenRef.current = true;
      if (!overlayModalOpenRef.current) {
        drawerCloseBtnRef.current?.focus({ preventScroll: true });
      }
      const onDrawerKeyDown = (e: KeyboardEvent) => {
        if (overlayModalOpenRef.current) return;
        if (e.key === 'Tab' && railRef.current) {
          const focusables = railRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
          );
          if (focusables.length === 0) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (!railRef.current.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          } else if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      };
      window.addEventListener('keydown', onDrawerKeyDown);
      return () => window.removeEventListener('keydown', onDrawerKeyDown);
    }

    if (wasMobileNavOpenRef.current) {
      wasMobileNavOpenRef.current = false;
      if (
        !overlayModalOpenRef.current &&
        menuBtnRef.current &&
        menuBtnRef.current.isConnected &&
        menuBtnRef.current.offsetParent !== null
      ) {
        menuBtnRef.current.focus({ preventScroll: true });
      }
    }
    return undefined;
  }, [mobileNavOpen]);

  // Guarded Ctrl/Cmd+K shortcut — never hijacks open modals or form fields
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (authModalOpen || showConflictModal) return;
        const target = e.target as HTMLElement | null;
        const inFormField =
          target !== null &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable);
        if (!searchOpen && inFormField) return;
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape' && mobileNavOpen && !searchOpen && !authModalOpen && !showConflictModal) {
        e.preventDefault();
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalOpen, showConflictModal, searchOpen, mobileNavOpen]);

  const navigateTo = useCallback(
    (view: ViewId, stopId?: string, query?: string, bestiaryTab?: BestiarySubTab) => {
      setActiveView(view);
      setMobileNavOpen(false);
      const nextHash = `#${stopId ?? view}`;
      if (typeof window !== 'undefined' && window.location.hash !== nextHash) {
        window.history.pushState(null, '', nextHash);
      }
      if (stopId && VALID_STOP_IDS.has(stopId)) {
        setViewQuery(null);
        setLastVisitedStop(stopId);
        setJumpTarget((prev) => ({ stopId, seq: (prev?.seq ?? 0) + 1 }));
      } else {
        setJumpTarget(null);
        if ((query && query.trim().length > 0) || bestiaryTab) {
          setViewQuery((prev) => ({
            view,
            query: query?.trim() ?? '',
            bestiaryTab,
            seq: (prev?.seq ?? 0) + 1,
          }));
        } else {
          setViewQuery(null);
        }
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }
    },
    [setLastVisitedStop],
  );

  const progress = useMemo(() => computeProgress(state.checked), [state.checked]);
  const cutoffGates = useMemo(
    () => computeCutoffGates(state.checked, state.preferences.guideMode),
    [state.checked, state.preferences.guideMode],
  );
  const nextCutoff = useMemo(
    () => cutoffGates.find((gate) => !gate.cleared) ?? null,
    [cutoffGates],
  );

  const activeStopId =
    state.lastVisitedStopId && VALID_STOP_IDS.has(state.lastVisitedStopId)
      ? state.lastVisitedStopId
      : WALKTHROUGH_STOPS[0].id;

  const bookmarkedStop = useMemo(
    () => WALKTHROUGH_STOPS.find((stop) => stop.id === activeStopId) ?? WALKTHROUGH_STOPS[0],
    [activeStopId],
  );

  const activeViewMeta =
    NAV_VIEWS.find((item) => item.id === activeView) ?? NAV_VIEWS[0];

  const handleOpenCloudSync = () => {
    ensureAuthSubscribed();
    if (conflict) {
      setConflictDismissed(false);
    } else {
      setAuthModalOpen(true);
    }
  };

  const syncLabel = getSyncButtonLabel(syncStatus, isFirebaseConfigured, Boolean(user));

  const asideClasses = mobileNavOpen
    ? 'fixed inset-y-0 left-0 z-40 w-72 max-w-[85vw] res-rail overflow-y-auto p-4 shadow-2xl'
    : focusMode
      ? 'hidden'
      : 'hidden lg:block lg:sticky lg:top-14 lg:h-[calc(100dvh-3.5rem)] lg:w-72 lg:shrink-0 res-rail overflow-y-auto p-4';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* Skip to Main Content Link */}
      <a
        href="#main-content"
        className="res-skip-link sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Slim Single-Row Topbar */}
      <header className="res-topbar sticky top-0 z-30 h-14 px-3 sm:px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-expanded={mobileNavOpen}
            aria-controls="res-nav-rail"
            className={`res-btn res-btn-secondary px-2.5 ${focusMode ? '' : 'lg:hidden'}`}
          >
            Menu
          </button>

          <a
            href={HUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="res-btn res-btn-ghost px-2.5 whitespace-nowrap hidden sm:inline-flex"
          >
            ← All Guides
          </a>

          <div className="flex items-center gap-2.5 min-w-0">
            <ResonanceCrystalCrest className="h-8 w-8 shrink-0" />
            <div className="min-w-0 leading-tight">
              <p className="font-display text-sm font-bold text-[var(--ink-primary)] truncate">
                {GUIDE_TITLE}
              </p>
              <p className="hidden md:block text-[11px] text-[var(--ink-muted)] truncate">
                {GUIDE_SUBTITLE}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Open guide search"
            className="res-btn res-btn-secondary px-2.5 sm:px-3"
          >
            <span>Search</span>
            <kbd className="hidden sm:inline font-mono text-[11px] text-[var(--ink-muted)]">
              Ctrl+K
            </kbd>
          </button>

          <button
            type="button"
            aria-pressed={focusMode}
            onClick={() => setFocusMode((prev) => !prev)}
            className={`res-btn px-2.5 hidden lg:inline-flex ${
              focusMode ? 'res-btn-active' : 'res-btn-secondary'
            }`}
          >
            {focusMode ? 'Focus: On' : 'Focus Mode'}
          </button>

          <button
            type="button"
            aria-pressed={state.preferences.spoilerSafe}
            onClick={() => setSpoilerSafe(!state.preferences.spoilerSafe)}
            className={`res-btn px-2.5 ${
              state.preferences.spoilerSafe ? 'res-btn-active' : 'res-btn-secondary'
            }`}
          >
            <span className="hidden sm:inline">
              {state.preferences.spoilerSafe ? 'Spoilers: Safe' : 'Spoilers: Shown'}
            </span>
            <span className="sm:hidden">
              {state.preferences.spoilerSafe ? 'Safe' : 'Open'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTheme(state.preferences.theme === 'dark' ? 'light' : 'dark')}
            aria-label={
              state.preferences.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            className="res-btn res-btn-secondary px-2.5"
          >
            {state.preferences.theme === 'dark' ? 'Dark' : 'Light'}
          </button>

          <button
            type="button"
            onClick={handleOpenCloudSync}
            className={`res-btn px-2.5 ${
              syncStatus === 'conflict' || syncStatus === 'error'
                ? 'res-btn-danger'
                : syncStatus === 'synced'
                  ? 'res-btn-active'
                  : 'res-btn-secondary'
            }`}
          >
            {syncLabel}
          </button>
        </div>
      </header>

      {/* Main Layout: Docked Left Crystal Rail + Reading Pane */}
      <div className="flex-1 flex relative">
        {mobileNavOpen && (
          <div
            className={`fixed inset-0 z-30 res-modal-backdrop ${focusMode ? '' : 'lg:hidden'}`}
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
        )}

        <aside
          ref={railRef}
          id="res-nav-rail"
          className={asideClasses}
          role={mobileNavOpen ? 'dialog' : undefined}
          aria-modal={mobileNavOpen ? true : undefined}
          aria-label={mobileNavOpen ? 'Guide navigation' : undefined}
        >
          <div className="space-y-4">
            {/* Mobile Drawer Close Row */}
            {mobileNavOpen && (
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                <a
                  href={HUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[var(--accent-azure)] hover:underline"
                >
                  ← All Guides
                </a>
                <button
                  ref={drawerCloseBtnRef}
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="res-btn res-btn-secondary min-h-8 px-2.5 py-1"
                >
                  Close
                </button>
              </div>
            )}

            {/* Overall Progress Card */}
            <div className="res-card p-3.5 space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--ink-primary)]">Overall Progress</p>
                <span className="font-mono text-xs font-bold text-[var(--accent-azure)]">
                  {progress.percent}%
                </span>
              </div>
              <progress
                className="res-progress"
                value={progress.percent}
                max={100}
                aria-label="Overall guide completion"
              />
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                  {progress.done} / {progress.total} completed
                </p>
                <span className="res-badge res-badge-azure">
                  {PLAYSTYLE_LABELS[state.preferences.guideMode]}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[var(--border-subtle)] text-[11px]">
                <div className="flex items-center justify-between rounded-md bg-[var(--surface-elevated)] px-2 py-1">
                  <span className="text-[var(--ink-muted)]">Story</span>
                  <span className="font-mono font-semibold text-[var(--ink-primary)]">
                    {progress.byCategory.walkthrough.done}/{progress.byCategory.walkthrough.total}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-md bg-[var(--surface-elevated)] px-2 py-1">
                  <span className="text-[var(--ink-muted)]">Visions</span>
                  <span className="font-mono font-semibold text-[var(--ink-primary)]">
                    {progress.byCategory.vision.done}/{progress.byCategory.vision.total}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-md bg-[var(--surface-elevated)] px-2 py-1">
                  <span className="text-[var(--ink-muted)]">Espers</span>
                  <span className="font-mono font-semibold text-[var(--ink-primary)]">
                    {progress.byCategory.esper.done}/{progress.byCategory.esper.total}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-md bg-[var(--surface-elevated)] px-2 py-1">
                  <span className="text-[var(--ink-muted)]">Arms/Foes</span>
                  <span className="font-mono font-semibold text-[var(--ink-primary)]">
                    {progress.byCategory['boss-arm'].done}/{progress.byCategory['boss-arm'].total}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-md bg-[var(--surface-elevated)] px-2 py-1">
                  <span className="text-[var(--ink-muted)]">World</span>
                  <span className="font-mono font-semibold text-[var(--ink-primary)]">
                    {progress.byCategory.collectible.done}/
                    {progress.byCategory.collectible.total}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-md bg-[var(--surface-elevated)] px-2 py-1">
                  <span className="text-[var(--ink-muted)]">Trophies</span>
                  <span className="font-mono font-semibold text-[var(--ink-primary)]">
                    {progress.byCategory.trophy.done}/{progress.byCategory.trophy.total}
                  </span>
                </div>
              </div>
            </div>

            {/* 6 View Navigation Buttons */}
            <nav aria-label="Guide sections" className="space-y-1">
              {NAV_VIEWS.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => navigateTo(item.id)}
                    className={`res-rail-item ${isActive ? 'res-rail-item-active' : ''}`}
                  >
                    <span className="text-sm font-semibold leading-snug">{item.label}</span>
                    <span className="font-mono text-[11px] text-[var(--ink-muted)] shrink-0">
                      {item.shortLabel}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Resume Current Stop */}
            <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Current Bookmark
              </p>
              <button
                type="button"
                onClick={() => navigateTo('walkthrough', bookmarkedStop.id)}
                className="w-full res-card p-3 text-left hover:border-[var(--accent-azure-border)] transition-colors space-y-1"
              >
                <p className="text-xs font-bold text-[var(--accent-azure)]">
                  Resume Stop {bookmarkedStop.order} · {bookmarkedStop.chapter}
                </p>
                <p className="text-xs text-[var(--ink-secondary)] line-clamp-2">
                  {formatSpoilerText(bookmarkedStop.title, state.preferences.spoilerSafe)}
                </p>
              </button>
            </div>

            {/* Active Next Cutoff Reminder Chip */}
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Cutoff Watch
              </p>
              {nextCutoff ? (
                <button
                  type="button"
                  onClick={() => navigateTo('walkthrough', nextCutoff.stopId)}
                  className="w-full res-cutoff-card p-3 text-left hover:border-[var(--accent-crimson)] transition-colors space-y-1"
                >
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent-crimson)]">
                    Next Cutoff · {nextCutoff.chapter}
                  </p>
                  <p className="text-xs font-semibold text-[var(--ink-primary)] leading-snug">
                    {nextCutoff.label}
                  </p>
                  <p className="text-[11px] text-[var(--ink-secondary)] leading-relaxed">
                    Jump to stop →
                  </p>
                </button>
              ) : (
                <div className="res-callout-emerald p-3 text-xs font-semibold text-[var(--accent-emerald)]">
                  All permanent cutoffs cleared
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Single Reading Area with Single Visible <h1> */}
        <main
          id="main-content"
          tabIndex={-1}
          className={`flex-1 min-w-0 mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 ${
            focusMode ? 'max-w-5xl' : 'max-w-4xl'
          }`}
        >
          <div className="mb-6 space-y-1.5">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent-azure)]">
              {GUIDE_TITLE} · {activeViewMeta.shortLabel}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)]">
              {activeViewMeta.label}
            </h1>
            <p className="text-sm text-[var(--ink-secondary)]">{activeViewMeta.description}</p>
          </div>

          {activeView === 'walkthrough' ? (
            <WalkthroughView
              checked={state.checked}
              onToggle={toggleItem}
              guideMode={state.preferences.guideMode}
              onGuideModeChange={setGuideMode}
              spoilerSafe={state.preferences.spoilerSafe}
              focusMode={focusMode}
              onToggleFocusMode={() => setFocusMode((prev) => !prev)}
              wakeLock={wakeLock}
              activeStopId={activeStopId}
              onSelectStop={setLastVisitedStop}
              jumpTarget={jumpTarget}
            />
          ) : (
            <Suspense
              fallback={
                <div
                  className="res-card p-8 text-center text-sm text-[var(--ink-muted)]"
                  role="status"
                >
                  Loading section…
                </div>
              }
            >
              {activeView === 'visions-party' && (
                <VisionsPartyView
                  checked={state.checked}
                  onToggle={toggleItem}
                  spoilerSafe={state.preferences.spoilerSafe}
                />
              )}
              {activeView === 'quests-world' && (
                <QuestsWorldView
                  checked={state.checked}
                  onToggle={toggleItem}
                  spoilerSafe={state.preferences.spoilerSafe}
                />
              )}
              {activeView === 'arms-gear' && (
                <ArmsGearView
                  checked={state.checked}
                  onToggle={toggleItem}
                  spoilerSafe={state.preferences.spoilerSafe}
                  onNavigate={navigateTo}
                  initialQuery={viewQuery?.view === 'arms-gear' ? viewQuery : null}
                />
              )}
              {activeView === 'bestiary' && (
                <BestiaryFarmingView
                  spoilerSafe={state.preferences.spoilerSafe}
                  onNavigate={navigateTo}
                  initialQuery={viewQuery?.view === 'bestiary' ? viewQuery : null}
                />
              )}
              {activeView === 'trophies' && (
                <TrophiesBackupView
                  checked={state.checked}
                  onToggle={toggleItem}
                  platformMode={state.preferences.platformMode}
                  onPlatformModeChange={setPlatformMode}
                  spoilerSafe={state.preferences.spoilerSafe}
                  notes={state.notes}
                  onNotesChange={setNotes}
                  onExportBackup={exportBackup}
                  onImportBackup={importBackup}
                  onResetProgress={resetProgress}
                />
              )}
            </Suspense>
          )}
        </main>
      </div>

      {/* Portaled Modals */}
      <CommandPalette
        open={searchOpen}
        onClose={handleCloseSearch}
        spoilerSafe={state.preferences.spoilerSafe}
        onNavigate={navigateTo}
      />

      <AuthSyncModal
        open={authModalOpen}
        onClose={handleCloseAuthModal}
        user={user}
        syncStatus={syncStatus}
        syncError={syncError}
        isFirebaseConfigured={isFirebaseConfigured}
        onForceSync={forcePushCloud}
        onSignOut={flushAndSignOut}
      />

      <SyncConflictModal
        conflict={showConflictModal ? conflict : null}
        spoilerSafe={state.preferences.spoilerSafe}
        onResolve={resolveConflict}
        onClose={handleDismissConflict}
      />
    </div>
  );
}
