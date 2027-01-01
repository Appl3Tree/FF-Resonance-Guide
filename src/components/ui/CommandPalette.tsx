import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { BestiarySubTab, SearchDocument, ViewId } from '../../types/guide';
import { loadSearchDocuments, searchDocuments } from '../../data/searchIndex';
import { formatSpoilerText } from '../../lib/spoilerText';

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpen?: () => void;
  spoilerSafe: boolean;
  onNavigate: (view: ViewId, stopId?: string, query?: string, bestiaryTab?: BestiarySubTab) => void;
}

export function CommandPalette({
  open,
  onClose,
  onOpen,
  spoilerSafe,
  onNavigate,
}: CommandPaletteProps) {
  const [docs, setDocs] = useState<SearchDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const navigatedRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!onOpen) return;
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onCloseRef.current();
        else onOpen();
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [open, onOpen]);

  useEffect(() => {
    if (!open || docs.length > 0) return;
    let cancelled = false;
    setLoading(true);
    setLoadFailed(false);
    void loadSearchDocuments()
      .then((loaded) => {
        if (!cancelled) {
          setDocs(loaded);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadFailed(true);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, docs.length]);

  const results = useMemo(() => {
    const trimmed = query.trim();
    const matched = trimmed ? searchDocuments(docs, trimmed, spoilerSafe) : docs.slice(0, 12);
    return matched.map((doc) => ({
      ...doc,
      displayTitle: formatSpoilerText(doc.title, spoilerSafe),
      displaySubtitle: formatSpoilerText(doc.subtitle, spoilerSafe),
    }));
  }, [docs, query, spoilerSafe]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open || !results[activeIndex]) return;
    document
      .getElementById(`res-search-opt-${results[activeIndex].id}`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open, results]);

  useEffect(() => {
    if (!open) return;
    navigatedRef.current = false;
    const prevFocus = document.activeElement as HTMLElement | null;
    inputRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      } else if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'input:not([disabled]), button:not([disabled])',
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
      if (navigatedRef.current) {
        document.getElementById('main-content')?.focus({ preventScroll: true });
      } else if (prevFocus && prevFocus.isConnected) {
        prevFocus.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const chooseResult = (chosen: SearchDocument) => {
    navigatedRef.current = true;
    const resolvedQuery = chosen.query ? formatSpoilerText(chosen.query, spoilerSafe) : undefined;
    onNavigate(chosen.view, chosen.stopId, resolvedQuery, chosen.bestiaryTab);
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 res-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Search Final Fantasy Resonance guide"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-2xl max-h-[calc(100dvh-5rem)] flex flex-col res-modal-panel overflow-hidden"
      >
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] p-3">
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-label="Search chapters, all 409 enemies, steals and drops, Visions, Espers, quests, Legendary Arms, or trophies"
            aria-expanded={results.length > 0}
            aria-controls={results.length > 0 ? 'res-search-listbox' : undefined}
            aria-activedescendant={
              results[activeIndex] ? `res-search-opt-${results[activeIndex].id}` : undefined
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((idx) => Math.min(idx + 1, Math.max(0, results.length - 1)));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((idx) => Math.max(idx - 1, 0));
              } else if (e.key === 'Enter' && results[activeIndex]) {
                e.preventDefault();
                chooseResult(results[activeIndex]);
              }
            }}
            placeholder="Search chapters, all 409 enemies, steals/drops, Visions, Espers, quests, or trophies…"
            className="flex-1 px-3 py-2 res-input"
          />
          <button
            type="button"
            onClick={onClose}
            className="res-btn res-btn-secondary font-mono"
          >
            ESC
          </button>
        </div>

        {loading ? (
          <p className="p-6 text-center text-sm text-[var(--ink-muted)]" role="status">
            Loading guide search…
          </p>
        ) : loadFailed ? (
          <p className="p-6 text-center text-sm text-[var(--accent-crimson)]" role="alert">
            Could not load guide search right now. Close and try opening search again.
          </p>
        ) : results.length === 0 ? (
          <p className="p-6 text-center text-sm text-[var(--ink-muted)]" role="status">
            No matching guide entries found.
          </p>
        ) : (
          <ul
            id="res-search-listbox"
            role="listbox"
            aria-label="Matching Final Fantasy Resonance guide entries"
            className="overflow-y-auto divide-y divide-[var(--border-subtle)] p-2 space-y-1"
          >
            {results.map((doc, idx) => (
              <li
                key={doc.id}
                id={`res-search-opt-${doc.id}`}
                role="option"
                aria-selected={idx === activeIndex}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => chooseResult(doc)}
                className={`cursor-pointer rounded-xl px-3 py-2.5 transition-colors flex items-start justify-between gap-3 ${
                  idx === activeIndex
                    ? 'bg-[var(--surface-elevated)]'
                    : 'hover:bg-[var(--surface-elevated)]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--ink-primary)] truncate">
                    {doc.displayTitle}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)] line-clamp-1">
                    {doc.displaySubtitle}
                  </p>
                </div>
                <span className="shrink-0 res-badge res-badge-azure font-mono">{doc.badge}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>,
    document.body,
  );
}
