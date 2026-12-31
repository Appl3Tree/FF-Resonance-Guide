import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { SyncConflict } from '../../types/guide';
import { TRACKABLE_BY_ID } from '../../data/trackables';
import { formatSpoilerText } from '../../lib/spoilerText';

export interface SyncConflictModalProps {
  conflict: SyncConflict | null;
  spoilerSafe?: boolean;
  onResolve: (choice: 'local' | 'cloud' | 'merge') => Promise<void>;
  onClose?: () => void;
}

export function SyncConflictModal({
  conflict,
  spoilerSafe,
  onResolve,
  onClose,
}: SyncConflictModalProps) {
  const [busy, setBusy] = useState(false);
  const mergeBtnRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const isOpen = Boolean(conflict);

  useEffect(() => {
    if (!isOpen) {
      setBusy(false);
      return;
    }
    const prevFocus = document.activeElement as HTMLElement | null;
    mergeBtnRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onCloseRef.current) {
        e.preventDefault();
        onCloseRef.current();
      } else if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!dialogRef.current.contains(document.activeElement)) {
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

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (prevFocus && prevFocus.isConnected) prevFocus.focus({ preventScroll: true });
    };
  }, [isOpen]);

  if (!conflict || typeof document === 'undefined') return null;

  const effectiveSpoilerSafe = spoilerSafe ?? conflict.local.preferences.spoilerSafe;

  const getItemLabel = (id: string): string => {
    const raw = TRACKABLE_BY_ID[id]?.label ?? id;
    return formatSpoilerText(raw, effectiveSpoilerSafe);
  };

  const notesDiffer =
    conflict.local.notes.trim().length > 0 &&
    conflict.cloud.notes.trim().length > 0 &&
    conflict.local.notes.trim() !== conflict.cloud.notes.trim();

  const handleResolve = async (choice: 'local' | 'cloud' | 'merge') => {
    setBusy(true);
    try {
      await onResolve(choice);
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 res-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="res-conflict-title"
      aria-describedby="res-conflict-desc"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-xl max-h-[calc(100dvh-2rem)] overflow-y-auto res-modal-panel p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="res-conflict-title"
              className="font-display text-lg font-bold text-[var(--accent-gold)]"
            >
              Choose Which Progress to Keep
            </h2>
            <p id="res-conflict-desc" className="text-xs text-[var(--ink-secondary)] mt-1">
              This device and your cloud account have different checked items or notes. Pick how you
              want to continue:
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="res-btn res-btn-ghost"
            >
              Later
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="res-callout-azure p-3.5 space-y-1.5">
            <p className="text-xs font-semibold text-[var(--accent-azure)]">
              Only on This Device ({conflict.onlyLocalIds.length})
            </p>
            <ul className="space-y-1 max-h-40 overflow-y-auto text-[var(--ink-secondary)]">
              {conflict.onlyLocalIds.slice(0, 12).map((id) => (
                <li key={id} className="text-xs">
                  • {getItemLabel(id)}
                </li>
              ))}
              {conflict.onlyLocalIds.length > 12 && (
                <li className="text-xs italic text-[var(--ink-muted)]">
                  +{conflict.onlyLocalIds.length - 12} more items…
                </li>
              )}
              {conflict.onlyLocalIds.length === 0 && (
                <li className="text-xs italic text-[var(--ink-muted)]">
                  No extra checked items on this device.
                </li>
              )}
            </ul>
          </div>

          <div className="res-callout-gold p-3.5 space-y-1.5">
            <p className="text-xs font-semibold text-[var(--accent-gold)]">
              Only in Cloud Save ({conflict.onlyCloudIds.length})
            </p>
            <ul className="space-y-1 max-h-40 overflow-y-auto text-[var(--ink-secondary)]">
              {conflict.onlyCloudIds.slice(0, 12).map((id) => (
                <li key={id} className="text-xs">
                  • {getItemLabel(id)}
                </li>
              ))}
              {conflict.onlyCloudIds.length > 12 && (
                <li className="text-xs italic text-[var(--ink-muted)]">
                  +{conflict.onlyCloudIds.length - 12} more items…
                </li>
              )}
              {conflict.onlyCloudIds.length === 0 && (
                <li className="text-xs italic text-[var(--ink-muted)]">
                  No extra checked items in your cloud save.
                </li>
              )}
            </ul>
          </div>
        </div>

        {notesDiffer && (
          <p className="text-xs text-[var(--ink-secondary)] res-card px-3 py-2">
            Your personal notes also differ between this device and your cloud save. Choosing{' '}
            <strong>Merge Both</strong> keeps both sets of notes together.
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleResolve('local')}
            className="res-btn res-btn-secondary"
          >
            Keep This Device
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleResolve('cloud')}
            className="res-btn res-btn-secondary"
          >
            Keep Cloud Save
          </button>
          <button
            ref={mergeBtnRef}
            type="button"
            disabled={busy}
            onClick={() => void handleResolve('merge')}
            className="res-btn res-btn-primary"
          >
            Merge Both
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
