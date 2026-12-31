import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type {
  GuideMode,
  GuidePreferences,
  GuideStateV2,
  PlatformMode,
  SyncConflict,
  SyncStatus,
  ThemeMode,
} from '../types/guide';
import {
  DEFAULT_PREFERENCES,
  clearAnonLocalState,
  createEmptyState,
  exportStateJson,
  hasAuthSessionHint,
  hasStoredLocalState,
  loadLocalState,
  parseImportJson,
  sanitizeState,
  saveLocalState,
  setAuthSessionHint,
  type ImportResult,
} from '../lib/storage';
import { THEME_STORAGE_KEY } from '../data/guideMeta';
import {
  IS_FIREBASE_CONFIGURED,
  loadCloudGuideState,
  saveCloudGuideState,
  signOutCloud,
  subscribeAuth,
} from '../lib/firebase';
import { diffGuideStates, mergeGuideStates, statesEquivalent } from '../lib/syncEngine';
import { syncCompanionHubSummary } from '../lib/progressAndGate';

const SYNC_DEBOUNCE_MS = 900;

interface ConflictMeta {
  ownerUid: string;
  authSeq: number;
  adoptedAnon: boolean;
}

export function useGuideProgress() {
  const [state, setState] = useState<GuideStateV2>(() => loadLocalState(null));
  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    IS_FIREBASE_CONFIGURED ? 'idle' : 'local-only',
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<SyncConflict | null>(null);
  const [authSubscribed, setAuthSubscribed] = useState<boolean>(
    () => IS_FIREBASE_CONFIGURED && hasAuthSessionHint(),
  );

  const stateRef = useRef(state);
  stateRef.current = state;

  const userRef = useRef<User | null>(null);
  const authSeqRef = useRef(0);
  const hydratedUidRef = useRef<string | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const pendingCloudPushRef = useRef<{ state: GuideStateV2; uid: string; seq: number } | null>(null);
  const lastSeenCloudUpdatedAtRef = useRef<number | null>(null);
  const conflictMetaRef = useRef<ConflictMeta | null>(null);

  const ensureAuthSubscribed = useCallback(() => {
    if (IS_FIREBASE_CONFIGURED) setAuthSubscribed(true);
  }, []);

  const enterCloudConflict = useCallback(
    (cloudState: GuideStateV2, uid: string, seq: number, adoptedAnon: boolean) => {
      const latestLocal = stateRef.current;
      lastSeenCloudUpdatedAtRef.current = cloudState.updatedAt;
      if (statesEquivalent(latestLocal, cloudState)) {
        setSyncStatus('synced');
        return;
      }
      const diff = diffGuideStates(latestLocal, cloudState);
      conflictMetaRef.current = {
        ownerUid: uid,
        authSeq: seq,
        adoptedAnon,
      };
      setConflict({
        local: latestLocal,
        cloud: cloudState,
        onlyLocalIds: diff.onlyLocalIds,
        onlyCloudIds: diff.onlyCloudIds,
      });
      setSyncStatus('conflict');
    },
    [],
  );

  useEffect(() => {
    const root = document.documentElement;
    if (state.preferences.theme === 'dark') {
      root.classList.add('dark');
      root.dataset.theme = 'dark';
    } else {
      root.classList.remove('dark');
      root.dataset.theme = 'light';
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, state.preferences.theme);
    } catch {
      // Ignore storage errors
    }
  }, [state.preferences.theme]);

  useEffect(() => {
    syncCompanionHubSummary({
      schemaVersion: 2,
      checked: state.checked,
      preferences: {
        ...DEFAULT_PREFERENCES,
        guideMode: state.preferences.guideMode,
      },
      notes: '',
      lastVisitedStopId: state.lastVisitedStopId,
      updatedAt: Date.now(),
    });
  }, [state.checked, state.preferences.guideMode, state.lastVisitedStopId]);

  const scheduleCloudPush = useCallback(
    (next: GuideStateV2, uid: string, seq: number) => {
      if (!IS_FIREBASE_CONFIGURED) return;
      if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
      pendingCloudPushRef.current = { state: next, uid, seq };
      syncTimerRef.current = window.setTimeout(async () => {
        syncTimerRef.current = null;
        pendingCloudPushRef.current = null;
        if (authSeqRef.current !== seq || userRef.current?.uid !== uid || conflictMetaRef.current) {
          return;
        }
        setSyncStatus('syncing');
        setSyncError(null);
        try {
          const result = await saveCloudGuideState(uid, next, {
            expectedCloudUpdatedAt: lastSeenCloudUpdatedAtRef.current,
          });
          if (authSeqRef.current !== seq || userRef.current?.uid !== uid) return;
          if (result.status === 'conflict') {
            enterCloudConflict(result.cloudState, uid, seq, false);
            return;
          }
          lastSeenCloudUpdatedAtRef.current = result.cloudUpdatedAt;
          setSyncStatus('synced');
        } catch {
          if (authSeqRef.current !== seq || userRef.current?.uid !== uid) return;
          setSyncStatus('error');
          setSyncError('Cloud sync could not finish. Your progress stays saved on this device.');
        }
      }, SYNC_DEBOUNCE_MS);
    },
    [enterCloudConflict],
  );

  const commitState = useCallback(
    (updater: (prev: GuideStateV2) => GuideStateV2) => {
      const uid = userRef.current?.uid ?? null;
      const seq = authSeqRef.current;
      const next = sanitizeState({ ...updater(stateRef.current), updatedAt: Date.now() });
      if (authSeqRef.current !== seq || (userRef.current?.uid ?? null) !== uid) return;
      stateRef.current = next;
      setState(next);
      saveLocalState(next, uid);
      if (conflictMetaRef.current) {
        setConflict((prevConflict) => {
          if (!prevConflict) return null;
          const diff = diffGuideStates(next, prevConflict.cloud);
          return {
            local: next,
            cloud: prevConflict.cloud,
            onlyLocalIds: diff.onlyLocalIds,
            onlyCloudIds: diff.onlyCloudIds,
          };
        });
        return;
      }
      if (uid && hydratedUidRef.current === uid) {
        scheduleCloudPush(next, uid, seq);
      }
    },
    [scheduleCloudPush],
  );

  useEffect(() => {
    if (!authSubscribed) return;
    const unsubscribe = subscribeAuth((nextUser) => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      pendingCloudPushRef.current = null;
      authSeqRef.current += 1;
      const seq = authSeqRef.current;
      userRef.current = nextUser;
      conflictMetaRef.current = null;
      lastSeenCloudUpdatedAtRef.current = null;
      setUser(nextUser);
      setConflict(null);
      setSyncError(null);

      if (!nextUser) {
        setAuthSessionHint(false);
        hydratedUidRef.current = null;
        const anonLocal = loadLocalState(null);
        stateRef.current = anonLocal;
        setState(anonLocal);
        setSyncStatus(IS_FIREBASE_CONFIGURED ? 'idle' : 'local-only');
        return;
      }

      setAuthSessionHint(true);
      const uid = nextUser.uid;
      hydratedUidRef.current = null;
      const scopedExists = hasStoredLocalState(uid);
      const scopedLocal = loadLocalState(uid);
      const anonLocal = loadLocalState(null);
      const adoptAnon =
        !scopedExists &&
        (Object.keys(anonLocal.checked).length > 0 || anonLocal.notes.trim().length > 0);
      const localBaseline = scopedExists
        ? scopedLocal
        : adoptAnon
          ? anonLocal
          : createEmptyState(anonLocal.preferences);

      stateRef.current = localBaseline;
      setState(localBaseline);
      setSyncStatus('loading');

      void (async () => {
        try {
          const cloud = await loadCloudGuideState(uid);
          if (authSeqRef.current !== seq || userRef.current?.uid !== uid) return;
          const latestLocal = stateRef.current;
          if (!cloud) {
            hydratedUidRef.current = uid;
            lastSeenCloudUpdatedAtRef.current = null;
            saveLocalState(latestLocal, uid);
            if (adoptAnon) clearAnonLocalState();
            setSyncStatus('syncing');
            const result = await saveCloudGuideState(uid, latestLocal, {
              expectedCloudUpdatedAt: null,
            });
            if (authSeqRef.current !== seq || userRef.current?.uid !== uid) return;
            if (result.status === 'conflict') {
              enterCloudConflict(result.cloudState, uid, seq, false);
              return;
            }
            lastSeenCloudUpdatedAtRef.current = result.cloudUpdatedAt;
            setSyncStatus('synced');
            return;
          }
          lastSeenCloudUpdatedAtRef.current = cloud.updatedAt;
          if (statesEquivalent(latestLocal, cloud)) {
            hydratedUidRef.current = uid;
            saveLocalState(cloud, uid);
            if (adoptAnon) clearAnonLocalState();
            stateRef.current = cloud;
            setState(cloud);
            setSyncStatus('synced');
            return;
          }
          const diff = diffGuideStates(latestLocal, cloud);
          const localHasData =
            Object.keys(latestLocal.checked).length > 0 || latestLocal.notes.trim().length > 0;
          const localIsNewerResetOrUncheck =
            scopedExists &&
            latestLocal.updatedAt > cloud.updatedAt &&
            diff.onlyCloudIds.length > 0;

          if (!localHasData && !localIsNewerResetOrUncheck) {
            hydratedUidRef.current = uid;
            saveLocalState(cloud, uid);
            if (adoptAnon) clearAnonLocalState();
            stateRef.current = cloud;
            setState(cloud);
            setSyncStatus('synced');
            return;
          }
          if (diff.hasConflict || localIsNewerResetOrUncheck) {
            conflictMetaRef.current = {
              ownerUid: uid,
              authSeq: seq,
              adoptedAnon: adoptAnon,
            };
            setConflict({
              local: latestLocal,
              cloud,
              onlyLocalIds: diff.onlyLocalIds,
              onlyCloudIds: diff.onlyCloudIds,
            });
            setSyncStatus('conflict');
            return;
          }
          const merged = mergeGuideStates(latestLocal, cloud);
          hydratedUidRef.current = uid;
          saveLocalState(merged, uid);
          if (adoptAnon) clearAnonLocalState();
          stateRef.current = merged;
          setState(merged);
          setSyncStatus('syncing');
          const result = await saveCloudGuideState(uid, merged, {
            expectedCloudUpdatedAt: cloud.updatedAt,
          });
          if (authSeqRef.current !== seq || userRef.current?.uid !== uid) return;
          if (result.status === 'conflict') {
            enterCloudConflict(result.cloudState, uid, seq, false);
            return;
          }
          lastSeenCloudUpdatedAtRef.current = result.cloudUpdatedAt;
          setSyncStatus('synced');
        } catch {
          if (authSeqRef.current !== seq || userRef.current?.uid !== uid) return;
          setSyncStatus('error');
          setSyncError(
            'Could not load your cloud save right now. Progress saved on this device is safe.',
          );
        }
      })();
    });

    return () => {
      if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
      unsubscribe();
    };
  }, [authSubscribed, enterCloudConflict]);

  const resolveConflict = useCallback(
    async (choice: 'local' | 'cloud' | 'merge') => {
      const meta = conflictMetaRef.current;
      if (!conflict || !meta) return;
      const { ownerUid, authSeq, adoptedAnon } = meta;
      if (authSeqRef.current !== authSeq || userRef.current?.uid !== ownerUid) {
        conflictMetaRef.current = null;
        setConflict(null);
        return;
      }
      const latestLocal = stateRef.current;
      hydratedUidRef.current = ownerUid;
      conflictMetaRef.current = null;

      if (choice === 'cloud') {
        const adopted = sanitizeState(conflict.cloud);
        lastSeenCloudUpdatedAtRef.current = adopted.updatedAt;
        saveLocalState(adopted, ownerUid);
        if (adoptedAnon) clearAnonLocalState();
        stateRef.current = adopted;
        setState(adopted);
        setConflict(null);
        setSyncError(null);
        setSyncStatus('synced');
        return;
      }

      const chosen =
        choice === 'local' ? latestLocal : mergeGuideStates(latestLocal, conflict.cloud);
      const next = sanitizeState({ ...chosen, updatedAt: Date.now() });
      saveLocalState(next, ownerUid);
      if (adoptedAnon) clearAnonLocalState();
      stateRef.current = next;
      setState(next);
      setConflict(null);
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const result = await saveCloudGuideState(ownerUid, next, { force: true });
        if (authSeqRef.current !== authSeq || userRef.current?.uid !== ownerUid) return;
        if (result.status === 'saved') {
          lastSeenCloudUpdatedAtRef.current = result.cloudUpdatedAt;
          setSyncStatus('synced');
        }
      } catch {
        if (authSeqRef.current !== authSeq || userRef.current?.uid !== ownerUid) return;
        setSyncStatus('error');
        setSyncError(
          'Could not save your choice to your cloud account right now. Your progress stays saved on this device.',
        );
      }
    },
    [conflict],
  );

  const toggleItem = useCallback(
    (id: string) => {
      commitState((prev) => {
        const nextChecked = Object.assign(
          Object.create(null) as Record<string, boolean>,
          prev.checked,
        );
        if (Object.prototype.hasOwnProperty.call(nextChecked, id) && nextChecked[id]) {
          delete nextChecked[id];
        } else {
          nextChecked[id] = true;
        }
        return { ...prev, checked: nextChecked };
      });
    },
    [commitState],
  );

  const setPreference = useCallback(
    <K extends keyof GuidePreferences>(key: K, value: GuidePreferences[K]) => {
      commitState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, [key]: value },
      }));
    },
    [commitState],
  );

  const setTheme = useCallback(
    (theme: ThemeMode) => setPreference('theme', theme),
    [setPreference],
  );
  const setPlatformMode = useCallback(
    (mode: PlatformMode) => setPreference('platformMode', mode),
    [setPreference],
  );
  const setGuideMode = useCallback(
    (mode: GuideMode) => setPreference('guideMode', mode),
    [setPreference],
  );
  const setSpoilerSafe = useCallback(
    (safe: boolean) => setPreference('spoilerSafe', safe),
    [setPreference],
  );
  const setNotes = useCallback(
    (notes: string) => commitState((prev) => ({ ...prev, notes })),
    [commitState],
  );
  const setLastVisitedStop = useCallback(
    (stopId: string) => commitState((prev) => ({ ...prev, lastVisitedStopId: stopId })),
    [commitState],
  );

  const exportBackup = useCallback((): string => exportStateJson(stateRef.current), []);

  const importBackup = useCallback(
    (rawText: string): ImportResult => {
      const parsed = parseImportJson(rawText);
      if (parsed.ok && parsed.state) {
        const incoming = parsed.state;
        commitState(() => incoming);
      }
      return parsed;
    },
    [commitState],
  );

  const replaceState = useCallback(
    (incoming: GuideStateV2) => commitState(() => incoming),
    [commitState],
  );

  const resetProgress = useCallback(
    () => commitState((prev) => createEmptyState(prev.preferences)),
    [commitState],
  );

  const forcePushCloud = useCallback(async () => {
    const uid = userRef.current?.uid;
    const seq = authSeqRef.current;
    if (
      !uid ||
      !IS_FIREBASE_CONFIGURED ||
      hydratedUidRef.current !== uid ||
      conflictMetaRef.current
    ) {
      return;
    }
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    pendingCloudPushRef.current = null;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const result = await saveCloudGuideState(uid, stateRef.current, {
        expectedCloudUpdatedAt: lastSeenCloudUpdatedAtRef.current,
      });
      if (authSeqRef.current !== seq || userRef.current?.uid !== uid) return;
      if (result.status === 'conflict') {
        enterCloudConflict(result.cloudState, uid, seq, false);
        return;
      }
      lastSeenCloudUpdatedAtRef.current = result.cloudUpdatedAt;
      setSyncStatus('synced');
    } catch {
      if (authSeqRef.current !== seq || userRef.current?.uid !== uid) return;
      setSyncStatus('error');
      setSyncError(
        'Could not sync to your cloud account right now. Your progress stays saved on this device.',
      );
    }
  }, [enterCloudConflict]);

  const flushAndSignOut = useCallback(async () => {
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    const pending = pendingCloudPushRef.current;
    pendingCloudPushRef.current = null;
    if (
      pending &&
      IS_FIREBASE_CONFIGURED &&
      authSeqRef.current === pending.seq &&
      userRef.current?.uid === pending.uid &&
      hydratedUidRef.current === pending.uid &&
      !conflictMetaRef.current
    ) {
      setSyncStatus('syncing');
      try {
        const result = await saveCloudGuideState(pending.uid, pending.state, {
          expectedCloudUpdatedAt: lastSeenCloudUpdatedAtRef.current,
        });
        if (result.status === 'saved') {
          lastSeenCloudUpdatedAtRef.current = result.cloudUpdatedAt;
        }
      } catch {
        // Proceed with sign-out; local device progress remains safely stored
      }
    }
    await signOutCloud();
  }, []);

  return {
    state,
    user,
    syncStatus,
    syncError,
    conflict,
    isFirebaseConfigured: IS_FIREBASE_CONFIGURED,
    toggleItem,
    setNotes,
    setTheme,
    setPlatformMode,
    setGuideMode,
    setSpoilerSafe,
    setLastVisitedStop,
    exportBackup,
    importBackup,
    replaceState,
    resetProgress,
    resolveConflict,
    forcePushCloud,
    flushAndSignOut,
    ensureAuthSubscribed,
  };
}

export interface WakeLockController {
  supported: boolean;
  enabled: boolean;
  active: boolean;
  statusMessage: string | null;
  toggle: () => void;
}

export function useWakeLock(): WakeLockController {
  const supported =
    typeof navigator !== 'undefined' && typeof navigator.wakeLock?.request === 'function';
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState<'waiting' | 'active' | 'declined'>('waiting');

  useEffect(() => {
    if (!enabled || !supported) return;
    let cancelled = false;
    let requesting = false;
    let lock: WakeLockSentinel | undefined;

    async function acquire() {
      if (
        cancelled ||
        requesting ||
        (lock && !lock.released) ||
        document.visibilityState !== 'visible'
      ) {
        return;
      }
      requesting = true;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (cancelled || document.visibilityState !== 'visible') {
          if (!next.released) void next.release().catch(() => {});
          return;
        }
        lock = next;
        next.addEventListener(
          'release',
          () => {
            if (cancelled || lock !== next) return;
            lock = undefined;
            setStatus('waiting');
          },
          { once: true },
        );
        setStatus(next.released ? 'waiting' : 'active');
      } catch {
        if (!cancelled) setStatus('declined');
      } finally {
        requesting = false;
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'visible') void acquire();
    }

    document.addEventListener('visibilitychange', onVisibilityChange);
    void acquire();
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (lock && !lock.released) void lock.release().catch(() => {});
    };
  }, [enabled, supported]);

  const toggle = useCallback(() => {
    setStatus('waiting');
    setEnabled((value) => !value);
  }, []);

  return {
    supported,
    enabled,
    active: enabled && status === 'active',
    statusMessage:
      enabled && status === 'declined'
        ? 'Your browser or battery saver paused Keep Screen Awake.'
        : null,
    toggle,
  };
}
