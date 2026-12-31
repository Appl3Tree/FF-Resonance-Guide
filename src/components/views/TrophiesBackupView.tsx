import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PlatformMode, TrophyEntry } from '../../types/guide';
import { PATCH_V102_NOTE, PLATFORM_EDITIONS } from '../../data/guideMeta';
import { TROPHIES } from '../../data/trophiesPlatformsData';
import {
  MAX_IMPORT_BYTES,
  clampNotesToUtf8Bytes,
  utf8ByteLength,
  type ImportResult,
} from '../../lib/storage';
import { formatSpoilerText } from '../../lib/spoilerText';
import { SpoilerText } from '../ui/SpoilerText';

export interface TrophiesBackupViewProps {
  checked: Record<string, boolean>;
  onToggle: (id: string) => void;
  platformMode: PlatformMode;
  onPlatformModeChange: (mode: PlatformMode) => void;
  spoilerSafe: boolean;
  notes: string;
  onNotesChange: (nextNotes: string) => void;
  onExportBackup: () => string;
  onImportBackup: (rawText: string) => ImportResult;
  onResetProgress: () => void;
}

type TrophyStatusFilter = 'all' | 'remaining' | 'completed';

const TIER_BADGE_CLASS: Record<TrophyEntry['tier'], string> = {
  Platinum: 'res-badge-azure',
  Gold: 'res-badge-gold',
  Silver: '',
  Bronze: '',
};

export function TrophiesBackupView({
  checked,
  onToggle,
  platformMode,
  onPlatformModeChange,
  spoilerSafe,
  notes,
  onNotesChange,
  onExportBackup,
  onImportBackup,
  onResetProgress,
}: TrophiesBackupViewProps) {
  const [statusFilter, setStatusFilter] = useState<TrophyStatusFilter>('all');
  const [backupNotice, setBackupNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    fileName: string;
    rawText: string;
  } | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [draftNotes, setDraftNotes] = useState(notes);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const draftNotesRef = useRef(draftNotes);
  draftNotesRef.current = draftNotes;
  const notesPropRef = useRef(notes);
  notesPropRef.current = notes;
  const onNotesChangeRef = useRef(onNotesChange);
  onNotesChangeRef.current = onNotesChange;
  const notesTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setDraftNotes(notes);
  }, [notes]);

  const flushDraftNotes = useCallback(() => {
    if (notesTimerRef.current !== null) {
      window.clearTimeout(notesTimerRef.current);
      notesTimerRef.current = null;
    }
    if (draftNotesRef.current !== notesPropRef.current) {
      onNotesChangeRef.current(draftNotesRef.current);
    }
  }, []);

  useEffect(() => {
    window.addEventListener('pagehide', flushDraftNotes);
    return () => {
      window.removeEventListener('pagehide', flushDraftNotes);
      flushDraftNotes();
    };
  }, [flushDraftNotes]);

  const handleNotesInput = (raw: string) => {
    const clamped = clampNotesToUtf8Bytes(raw);
    setDraftNotes(clamped);
    if (notesTimerRef.current !== null) window.clearTimeout(notesTimerRef.current);
    notesTimerRef.current = window.setTimeout(() => {
      notesTimerRef.current = null;
      onNotesChangeRef.current(clamped);
    }, 250);
  };

  const trophyStats = useMemo(() => {
    let done = 0;
    let earnedG = 0;
    for (const trophy of TROPHIES) {
      if (checked[trophy.trackableId]) {
        done += 1;
        earnedG += trophy.xboxG;
      }
    }
    return {
      done,
      total: TROPHIES.length,
      percent: Math.round((done / TROPHIES.length) * 100),
      earnedG,
    };
  }, [checked]);

  const filteredTrophies = useMemo(
    () =>
      TROPHIES.filter((trophy) => {
        const isDone = Boolean(checked[trophy.trackableId]);
        if (statusFilter === 'remaining') return !isDone;
        if (statusFilter === 'completed') return isDone;
        return true;
      }),
    [checked, statusFilter],
  );

  const notesByteCount = useMemo(() => utf8ByteLength(draftNotes), [draftNotes]);

  const handleSaveBackup = () => {
    flushDraftNotes();
    setPendingImport(null);
    setConfirmingReset(false);
    const content = onExportBackup();
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'ff-resonance-backup.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setBackupNotice({
      kind: 'success',
      text: 'Backup file saved to your downloads folder.',
    });
  };

  const handleChooseBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setConfirmingReset(false);
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setPendingImport(null);
      setBackupNotice({
        kind: 'error',
        text: 'This backup file is too large (maximum allowed size is 512 KB).',
      });
      return;
    }
    try {
      const rawText = await file.text();
      setBackupNotice(null);
      setPendingImport({ fileName: file.name, rawText });
    } catch {
      setPendingImport(null);
      setBackupNotice({
        kind: 'error',
        text: 'Could not read the selected file. Please try again.',
      });
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    const result = onImportBackup(pendingImport.rawText);
    setPendingImport(null);
    if (result.ok) {
      setBackupNotice({
        kind: 'success',
        text: 'Backup file loaded! Your checklist and personal notes have been restored.',
      });
    } else {
      setBackupNotice({
        kind: 'error',
        text: result.error ?? 'Could not load this backup file.',
      });
    }
  };

  const handleConfirmReset = () => {
    onResetProgress();
    setConfirmingReset(false);
    setPendingImport(null);
    setBackupNotice({
      kind: 'success',
      text: 'All checklist progress and personal notes have been cleared.',
    });
  };

  return (
    <div className="space-y-8">
      {/* Platform Toggle & Trophy Summary */}
      <section className="res-card p-5 space-y-4" aria-labelledby="res-trophy-summary-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2
              id="res-trophy-summary-heading"
              className="font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              Trophy &amp; Milestone Checklist (40 Total)
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Zero missable trophies — every difficulty counts (Casual, Normal, and Expert).
            </p>
          </div>
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Select platform mode"
          >
            <button
              type="button"
              aria-pressed={platformMode === 'ps5-steam-xbox'}
              onClick={() => onPlatformModeChange('ps5-steam-xbox')}
              className={`res-btn ${
                platformMode === 'ps5-steam-xbox' ? 'res-btn-active' : 'res-btn-secondary'
              }`}
            >
              PS5 / Steam / Xbox (40)
            </button>
            <button
              type="button"
              aria-pressed={platformMode === 'switch-complete'}
              onClick={() => onPlatformModeChange('switch-complete')}
              className={`res-btn ${
                platformMode === 'switch-complete' ? 'res-btn-active' : 'res-btn-secondary'
              }`}
            >
              Switch / Switch 2 (No System Trophies)
            </button>
          </div>
        </div>

        {platformMode === 'switch-complete' && (
          <div className="res-callout-azure p-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            <strong className="text-[var(--accent-azure)]">Nintendo Switch &amp; Switch 2: </strong>
            Switch editions do not have built-in platform trophies, so you can use all 40 items
            below as an in-guide completion checklist alongside your walkthrough progress.
          </div>
        )}

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--ink-primary)]">
              {trophyStats.done} / {trophyStats.total} completed ({trophyStats.percent}%)
            </span>
            {platformMode === 'ps5-steam-xbox' && (
              <span className="font-mono text-[var(--accent-gold)]">
                Xbox Gamerscore: {trophyStats.earnedG} / 1,000G
              </span>
            )}
          </div>
          <progress
            className="res-progress"
            value={trophyStats.percent}
            max={100}
            aria-label="Trophy checklist completion"
          />
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3"
          role="group"
          aria-label="Filter trophies by status"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${TROPHIES.length})` },
                { id: 'remaining', label: `Remaining (${TROPHIES.length - trophyStats.done})` },
                { id: 'completed', label: `Completed (${trophyStats.done})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`res-btn min-h-8 px-2.5 py-1 ${
                  statusFilter === tab.id ? 'res-btn-active' : 'res-btn-ghost'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs text-[var(--ink-muted)]">
            Showing {filteredTrophies.length} of {TROPHIES.length}
          </span>
        </div>
      </section>

      {/* 40 Checkable Trophies */}
      {filteredTrophies.length === 0 ? (
        <div className="res-card p-6 text-center space-y-3">
          <p className="text-sm text-[var(--ink-secondary)]">
            {statusFilter === 'remaining'
              ? 'Every single trophy is checked off — congratulations!'
              : 'No trophies checked off yet.'}
          </p>
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className="res-btn res-btn-secondary"
          >
            Show All 40 Trophies
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {filteredTrophies.map((trophy) => {
            const isDone = Boolean(checked[trophy.trackableId]);
            return (
              <article
                key={trophy.id}
                className={`p-4 space-y-2 ${
                  trophy.tier === 'Platinum' ? 'res-moment-card' : 'res-card'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <label className="-m-1.5 p-1.5 mt-0 flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => onToggle(trophy.trackableId)}
                      aria-label={`Mark trophy ${formatSpoilerText(trophy.title, spoilerSafe)} earned`}
                      className="h-4 w-4 rounded accent-[var(--accent-azure)] cursor-pointer"
                    />
                  </label>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <h3
                        className={`text-sm font-bold ${
                          isDone
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        <span className="font-mono text-xs text-[var(--ink-muted)] mr-1.5">
                          #{trophy.number}
                        </span>
                        <SpoilerText text={trophy.title} spoilerSafe={spoilerSafe} />
                      </h3>
                      <div className="flex flex-wrap items-center gap-1">
                        {platformMode === 'ps5-steam-xbox' && (
                          <>
                            <span className={`res-badge ${TIER_BADGE_CLASS[trophy.tier]}`}>
                              {trophy.tier}
                            </span>
                            <span className="res-badge font-mono">{trophy.xboxG}G</span>
                          </>
                        )}
                        {trophy.hidden && <span className="res-badge">Hidden</span>}
                        <span className="res-badge">{trophy.earliestChapter}</span>
                      </div>
                    </div>
                    <p className="text-xs font-medium text-[var(--ink-primary)]">
                      <SpoilerText text={trophy.description} spoilerSafe={spoilerSafe} />
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                      <SpoilerText text={trophy.guideTip} spoilerSafe={spoilerSafe} />
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Update v1.0.2.0 Callout */}
      <section className="res-callout-gold p-5 space-y-2.5" aria-labelledby="res-patch-heading">
        <h2 id="res-patch-heading" className="font-display text-base font-bold text-[var(--accent-gold)]">
          {PATCH_V102_NOTE.title}
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-[var(--ink-primary)]">
          {PATCH_V102_NOTE.points.map((point, idx) => (
            <li key={idx} className="leading-relaxed">
              {point}
            </li>
          ))}
        </ul>
      </section>

      {/* Platform & Edition Matrix */}
      <section className="space-y-3.5" aria-labelledby="res-platforms-heading">
        <div>
          <h2
            id="res-platforms-heading"
            className="font-display text-xl font-bold text-[var(--ink-primary)]"
          >
            Platform &amp; Edition Matrix
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Performance, trophy support, and save-transfer details across every release.
          </p>
        </div>

        <div className="res-card overflow-x-auto p-3 sm:p-4">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-muted)]">
                <th className="py-2 pr-3 font-semibold whitespace-nowrap">Platform</th>
                <th className="py-2 px-3 font-semibold">Trophies / Achievements</th>
                <th className="py-2 px-3 font-semibold">Performance</th>
                <th className="py-2 pl-3 font-semibold">Edition Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {PLATFORM_EDITIONS.map((edition) => (
                <tr key={edition.platform}>
                  <td className="py-2.5 pr-3 font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                    {edition.platform}
                  </td>
                  <td className="py-2.5 px-3 text-[var(--ink-secondary)]">
                    {edition.achievements}
                  </td>
                  <td className="py-2.5 px-3 text-[var(--ink-secondary)]">
                    {edition.performance}
                  </td>
                  <td className="py-2.5 pl-3 text-[var(--ink-secondary)]">{edition.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Personal Run Scratchpad & Backup Controls */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5" aria-label="Scratchpad and backup tools">
        {/* Scratchpad */}
        <div className="res-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="res-run-scratchpad"
              className="font-display text-base font-bold text-[var(--ink-primary)]"
            >
              Personal Run Scratchpad
            </label>
            <span className="font-mono text-xs text-[var(--ink-muted)]">
              {(notesByteCount / 1024).toFixed(1)} / 16 KB
            </span>
          </div>
          <p className="text-xs text-[var(--ink-muted)]">
            Jot down party Vision setups, Tablet Shard counts, or remaining Magic Pots. Saved
            automatically on this device and included in your backup file and cloud sync.
          </p>
          <textarea
            id="res-run-scratchpad"
            rows={7}
            value={draftNotes}
            onChange={(e) => handleNotesInput(e.target.value)}
            onBlur={flushDraftNotes}
            placeholder="Example: Ch. 5 Airship gear bought — still need 12 more Tablet Shards and Odin trial…"
            className="res-input w-full p-3 resize-y leading-relaxed"
          />
        </div>

        {/* Backup & Reset */}
        <div className="res-card p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
              Backup File &amp; Reset
            </h2>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Your progress is saved automatically on this device. Save a backup file before
              switching browsers or clearing browser data, or load a previous backup anytime.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSaveBackup}
              className="res-btn res-btn-primary"
            >
              Save Backup File
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="res-btn res-btn-secondary"
            >
              Load Backup File
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleChooseBackupFile(e)}
              className="sr-only"
              aria-label="Choose a saved backup file to load"
            />
            <button
              type="button"
              onClick={() => {
                setPendingImport(null);
                setBackupNotice(null);
                setConfirmingReset(true);
              }}
              className="res-btn res-btn-danger"
            >
              Reset All Progress
            </button>
          </div>

          {pendingImport && (
            <div className="res-callout-gold p-3.5 space-y-2.5" role="region" aria-label="Confirm loading backup file">
              <p className="text-xs text-[var(--ink-primary)] leading-relaxed">
                Replace your current checklist and notes with{' '}
                <strong>{pendingImport.fileName}</strong>?
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  className="res-btn res-btn-primary"
                >
                  Confirm Load
                </button>
                <button
                  type="button"
                  onClick={() => setPendingImport(null)}
                  className="res-btn res-btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {confirmingReset && (
            <div className="res-callout-crimson p-3.5 space-y-2.5" role="region" aria-label="Confirm resetting progress">
              <p className="text-xs text-[var(--ink-primary)] leading-relaxed">
                Clear all 155 checkboxes and your personal scratchpad? Your theme, platform, and
                spoiler settings will stay untouched.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="res-btn res-btn-danger-solid"
                >
                  Yes, Reset Everything
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="res-btn res-btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {backupNotice && (
            <p
              role={backupNotice.kind === 'error' ? 'alert' : 'status'}
              className={`p-3 text-xs font-medium ${
                backupNotice.kind === 'error'
                  ? 'res-callout-crimson text-[var(--accent-crimson)]'
                  : 'res-callout-emerald text-[var(--accent-emerald)]'
              }`}
            >
              {backupNotice.text}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

export default TrophiesBackupView;
