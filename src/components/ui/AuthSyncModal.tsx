import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { User } from 'firebase/auth';
import type { SyncStatus } from '../../types/guide';
import {
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../../lib/firebase';

export interface AuthSyncModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  syncStatus: SyncStatus;
  syncError: string | null;
  isFirebaseConfigured: boolean;
  onForceSync: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

const SYNC_STATUS_LABELS: Record<SyncStatus, string> = {
  'local-only': 'Saved on this device only',
  idle: 'Ready',
  loading: 'Loading cloud save…',
  syncing: 'Syncing…',
  synced: 'Synced',
  conflict: 'Choose a save to keep',
  error: 'Could not sync',
};

function humanizeAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/popup-blocked')) {
    return 'Sign-in window was blocked. Allow popups for this site and try again.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Sign-in window was closed before finishing.';
  }
  if (raw.includes('auth/cancelled-popup-request')) {
    return 'Another sign-in window was already open. Finish or close it and try again.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Choose a password with at least 6 characters.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with that email already exists. Try signing in instead.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many tries in a row. Wait a moment and try again.';
  }
  if (raw.includes('auth/network-request-failed')) {
    return 'Connection error. Check your internet connection and try again.';
  }
  return 'Sign-in failed. Check your email and password and try again.';
}

export function AuthSyncModal({
  open,
  onClose,
  user,
  syncStatus,
  syncError,
  isFirebaseConfigured,
  onForceSync,
  onSignOut,
}: AuthSyncModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) {
      setPassword('');
      setError(null);
      setMessage(null);
      return;
    }
    const prevFocus = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      } else if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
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
  }, [open]);

  useEffect(() => {
    setPassword('');
  }, [user]);

  if (!open || typeof document === 'undefined') return null;

  const handleSignOut = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await onSignOut();
    } catch {
      setError('Could not sign out right now. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err) {
      setError(humanizeAuthError(err));
      window.requestAnimationFrame(() => closeBtnRef.current?.focus({ preventScroll: true }));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
        setPassword('');
        onClose();
      } else if (mode === 'signup') {
        await signUpWithEmail(email, password);
        setPassword('');
        onClose();
      } else {
        try {
          await sendPasswordReset(email);
        } catch (resetErr) {
          const msg = resetErr instanceof Error ? resetErr.message : String(resetErr);
          if (!msg.includes('auth/user-not-found')) throw resetErr;
        }
        setMessage('If an account exists for that email, a password reset link is on the way.');
      }
    } catch (err) {
      setError(humanizeAuthError(err));
      window.requestAnimationFrame(() => closeBtnRef.current?.focus({ preventScroll: true }));
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 res-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="res-auth-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto res-modal-panel p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="res-auth-modal-title"
              className="font-display text-lg font-bold text-[var(--ink-primary)]"
            >
              Cloud Account &amp; Sync
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Keep your Final Fantasy Resonance checklist and notes synced across devices.
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="res-btn res-btn-secondary"
          >
            Close
          </button>
        </div>

        {!isFirebaseConfigured ? (
          <div className="res-callout-gold p-4 space-y-2 text-[var(--ink-secondary)]">
            <p className="text-sm font-semibold text-[var(--accent-gold)]">
              Saved on This Device Only
            </p>
            <p className="text-xs leading-relaxed">
              Cloud account sync is not turned on for this site right now. Everything you check off
              is saved automatically on this device, and you can save or load a backup file anytime
              in the Trophies &amp; Backup view.
            </p>
          </div>
        ) : user ? (
          <div className="space-y-4">
            <div className="res-callout-azure p-4 space-y-1.5">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                {user.email ?? 'Signed-in cloud account'}
              </p>
              <p className="text-xs text-[var(--ink-secondary)]">
                Status:{' '}
                <span className="font-semibold text-[var(--accent-azure)]">
                  {SYNC_STATUS_LABELS[syncStatus]}
                </span>
              </p>
              {syncError && (
                <p role="alert" className="text-xs font-medium text-[var(--accent-crimson)]">
                  {syncError}
                </p>
              )}
              {error && (
                <p role="alert" className="text-xs font-medium text-[var(--accent-crimson)]">
                  {error}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={
                  busy ||
                  syncStatus === 'loading' ||
                  syncStatus === 'syncing' ||
                  syncStatus === 'conflict'
                }
                onClick={() => void onForceSync()}
                className="res-btn res-btn-primary"
              >
                Sync Now
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSignOut()}
                className="res-btn res-btn-secondary"
              >
                {busy ? 'Signing Out…' : 'Sign Out'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogle()}
              className="w-full res-btn res-btn-primary py-2.5 text-sm"
            >
              Continue with Google
            </button>

            <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
              <span className="h-px flex-1 bg-[var(--border-subtle)]" />
              <span>or use email and password</span>
              <span className="h-px flex-1 bg-[var(--border-subtle)]" />
            </div>

            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--surface-elevated)] p-1">
              {(['signin', 'signup', 'reset'] as const).map((nextMode) => (
                <button
                  key={nextMode}
                  type="button"
                  aria-pressed={mode === nextMode}
                  onClick={() => {
                    setMode(nextMode);
                    setError(null);
                    setMessage(null);
                  }}
                  className={`res-btn min-h-8 py-1.5 ${
                    mode === nextMode ? 'res-btn-active' : 'res-btn-ghost'
                  }`}
                >
                  {nextMode === 'signin'
                    ? 'Sign In'
                    : nextMode === 'signup'
                      ? 'Create'
                      : 'Reset'}
                </button>
              ))}
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
              <div>
                <label
                  htmlFor="res-auth-email"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Email Address
                </label>
                <input
                  id="res-auth-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 res-input"
                  placeholder="player@grandshelt.example"
                />
              </div>

              {mode !== 'reset' && (
                <div>
                  <label
                    htmlFor="res-auth-password"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    Password
                  </label>
                  <input
                    id="res-auth-password"
                    name="password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 res-input"
                    placeholder="At least 6 characters"
                  />
                </div>
              )}

              {error && (
                <p role="alert" className="text-xs font-medium text-[var(--accent-crimson)]">
                  {error}
                </p>
              )}
              {message && (
                <p role="status" className="text-xs font-medium text-[var(--accent-emerald)]">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full res-btn res-btn-secondary py-2.5 text-sm"
              >
                {busy
                  ? 'Working…'
                  : mode === 'signin'
                    ? 'Sign In with Email'
                    : mode === 'signup'
                      ? 'Create Cloud Account'
                      : 'Send Password Reset Link'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
