import type { GuideMode, GuideStateV2, TrackableCategory, TrackableItem } from '../types/guide';
import { COMPANION_KEY, CUTOFF_GATES } from '../data/guideMeta';
import { ALL_TRACKABLES } from '../data/trackables';

const TRUE_100_ONLY_GATE_IDS: Record<string, true> = {
  'gate-ch5-airship-shop': true,
  'gate-ch6-airship-shop': true,
  'gate-ch7-airship-shop': true,
};

export function isTrackableInGuideMode(item: TrackableItem, mode: GuideMode): boolean {
  if (mode === 'true100') return true;
  if (mode === 'platinum') {
    return item.tags.includes('base-story') || item.tags.includes('trophy');
  }
  return item.tags.includes('base-story');
}

export interface CategoryProgress {
  done: number;
  total: number;
}

export interface ProgressBreakdown {
  total: number;
  done: number;
  percent: number;
  byCategory: Record<TrackableCategory, CategoryProgress>;
}

export function computeProgress(checked: Record<string, boolean>): ProgressBreakdown {
  const byCategory: Record<TrackableCategory, CategoryProgress> = {
    walkthrough: { done: 0, total: 0 },
    vision: { done: 0, total: 0 },
    esper: { done: 0, total: 0 },
    'boss-arm': { done: 0, total: 0 },
    collectible: { done: 0, total: 0 },
    trophy: { done: 0, total: 0 },
  };

  let done = 0;
  for (const item of ALL_TRACKABLES) {
    byCategory[item.category].total += 1;
    if (Object.prototype.hasOwnProperty.call(checked, item.id) && checked[item.id] === true) {
      byCategory[item.category].done += 1;
      done += 1;
    }
  }

  const total = ALL_TRACKABLES.length;
  return {
    total,
    done,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
    byCategory,
  };
}

export interface CutoffGateStatus {
  id: string;
  label: string;
  chapter: string;
  stopId: string;
  severity: 'permanent' | 'lock-in';
  summary: string;
  cleared: boolean;
}

export function computeCutoffGates(
  checked: Record<string, boolean>,
  guideMode: GuideMode = 'true100',
): CutoffGateStatus[] {
  return CUTOFF_GATES.filter(
    (gate) => guideMode === 'true100' || !TRUE_100_ONLY_GATE_IDS[gate.id],
  ).map((gate) => ({
    id: gate.id,
    label: gate.label,
    chapter: gate.chapter,
    stopId: gate.stopId,
    severity: gate.severity,
    summary: gate.summary,
    cleared: gate.requiredIds.every(
      (req) => Object.prototype.hasOwnProperty.call(checked, req) && checked[req] === true,
    ),
  }));
}

export interface CompanionHubSummary {
  playstyle: GuideMode;
  progressPercent: number;
  doneCount: number;
  totalCount: number;
  lastVisitedStopId: string;
  updatedAt: number;
}

export function syncCompanionHubSummary(
  state: GuideStateV2,
  progress?: ProgressBreakdown,
): CompanionHubSummary {
  const breakdown = progress ?? computeProgress(state.checked);
  const summary: CompanionHubSummary = {
    playstyle: state.preferences.guideMode,
    progressPercent: breakdown.percent,
    doneCount: breakdown.done,
    totalCount: breakdown.total,
    lastVisitedStopId: state.lastVisitedStopId ?? '',
    updatedAt: state.updatedAt || Date.now(),
  };

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(COMPANION_KEY, JSON.stringify(summary));
    }
  } catch {
    // Ignore storage errors in private browsing or restricted contexts
  }

  return summary;
}
