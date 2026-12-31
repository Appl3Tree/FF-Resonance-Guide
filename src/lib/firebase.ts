import type * as FirebaseAuthModule from 'firebase/auth';
import type * as FirebaseFirestoreModule from 'firebase/firestore';
import type { Auth, User } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import type { GuideStateV2 } from '../types/guide';
import { GUIDE_SLUG } from '../data/guideMeta';
import { sanitizeState } from './storage';

function readEnvString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

const FIREBASE_CONFIG = {
  apiKey: readEnvString(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: readEnvString(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: readEnvString(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: readEnvString(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: readEnvString(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: readEnvString(import.meta.env.VITE_FIREBASE_APP_ID),
  measurementId: readEnvString(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID) || undefined,
};

export const IS_FIREBASE_CONFIGURED = Boolean(
  FIREBASE_CONFIG.apiKey &&
    FIREBASE_CONFIG.authDomain &&
    FIREBASE_CONFIG.projectId &&
    FIREBASE_CONFIG.appId,
);

interface FirebaseHandles {
  auth: Auth;
  db: Firestore;
  authMod: typeof FirebaseAuthModule;
  fsMod: typeof FirebaseFirestoreModule;
}

let handlesPromise: Promise<FirebaseHandles | null> | null = null;

async function getHandles(): Promise<FirebaseHandles | null> {
  if (!IS_FIREBASE_CONFIGURED) return null;
  if (!handlesPromise) {
    handlesPromise = (async () => {
      const [appMod, authMod, fsMod] = await Promise.all([
        import('firebase/app'),
        import('firebase/auth'),
        import('firebase/firestore'),
      ]);
      const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(FIREBASE_CONFIG);
      return {
        auth: authMod.getAuth(app),
        db: fsMod.getFirestore(app),
        authMod,
        fsMod,
      };
    })().catch((err) => {
      handlesPromise = null;
      throw err;
    });
  }
  return handlesPromise;
}

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  if (!IS_FIREBASE_CONFIGURED) {
    callback(null);
    return () => {};
  }
  let cancelled = false;
  let unsub: (() => void) | null = null;
  void getHandles()
    .then((handles) => {
      if (cancelled || !handles) return;
      unsub = handles.authMod.onAuthStateChanged(handles.auth, callback);
    })
    .catch(() => {
      if (!cancelled) callback(null);
    });
  return () => {
    cancelled = true;
    unsub?.();
  };
}

export async function signInWithGoogle(): Promise<void> {
  const handles = await getHandles();
  if (!handles) throw new Error('Cloud sync is not turned on for this site.');
  const provider = new handles.authMod.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await handles.authMod.signInWithPopup(handles.auth, provider);
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  const handles = await getHandles();
  if (!handles) throw new Error('Cloud sync is not turned on for this site.');
  await handles.authMod.signInWithEmailAndPassword(handles.auth, email.trim(), password);
}

export async function signUpWithEmail(email: string, password: string): Promise<void> {
  const handles = await getHandles();
  if (!handles) throw new Error('Cloud sync is not turned on for this site.');
  await handles.authMod.createUserWithEmailAndPassword(handles.auth, email.trim(), password);
}

export async function sendPasswordReset(email: string): Promise<void> {
  const handles = await getHandles();
  if (!handles) throw new Error('Cloud sync is not turned on for this site.');
  await handles.authMod.sendPasswordResetEmail(handles.auth, email.trim());
}

export async function signOutCloud(): Promise<void> {
  const handles = await getHandles();
  if (!handles) return;
  await handles.authMod.signOut(handles.auth);
}

function extractCloudUpdatedAt(raw: Record<string, unknown>): number {
  if (
    typeof raw.clientUpdatedAt === 'number' &&
    Number.isFinite(raw.clientUpdatedAt) &&
    raw.clientUpdatedAt >= 0
  ) {
    return Math.floor(raw.clientUpdatedAt);
  }
  if (typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) && raw.updatedAt >= 0) {
    return Math.floor(raw.updatedAt);
  }
  const ts = raw.updatedAt as { toMillis?: () => number } | undefined;
  if (ts && typeof ts.toMillis === 'function') {
    const ms = ts.toMillis();
    if (Number.isFinite(ms) && ms >= 0) return Math.floor(ms);
  }
  return 0;
}

export type SaveCloudResult =
  | { status: 'saved'; cloudUpdatedAt: number }
  | { status: 'conflict'; cloudState: GuideStateV2 };

export interface SaveCloudOptions {
  expectedCloudUpdatedAt?: number | null;
  force?: boolean;
}

export function evaluateCloudWriteRevision(
  existingCloudState: GuideStateV2 | null,
  expectedCloudUpdatedAt: number | null | undefined,
  force = false,
): 'write' | 'conflict' {
  if (force || !existingCloudState || expectedCloudUpdatedAt === undefined) {
    return 'write';
  }
  const existingRev = existingCloudState.updatedAt;
  if (existingRev > 0 && existingRev !== expectedCloudUpdatedAt) {
    return 'conflict';
  }
  return 'write';
}

export async function loadCloudGuideState(uid: string): Promise<GuideStateV2 | null> {
  const handles = await getHandles();
  if (!handles) return null;
  const ref = handles.fsMod.doc(handles.db, 'users', uid, 'guides', GUIDE_SLUG);
  const snap = await handles.fsMod.getDoc(ref);
  if (!snap.exists()) return null;
  const raw = snap.data() as Record<string, unknown>;
  return sanitizeState({ ...raw, updatedAt: extractCloudUpdatedAt(raw) });
}

export async function saveCloudGuideState(
  uid: string,
  state: GuideStateV2,
  options?: SaveCloudOptions,
): Promise<SaveCloudResult> {
  const handles = await getHandles();
  const clean = sanitizeState(state);
  if (!handles) {
    return { status: 'saved', cloudUpdatedAt: clean.updatedAt };
  }
  const ref = handles.fsMod.doc(handles.db, 'users', uid, 'guides', GUIDE_SLUG);
  return handles.fsMod.runTransaction(handles.db, async (tx) => {
    const snap = await tx.get(ref);
    let existingCloudState: GuideStateV2 | null = null;
    if (snap.exists()) {
      const raw = snap.data() as Record<string, unknown>;
      const existingRev = extractCloudUpdatedAt(raw);
      existingCloudState = sanitizeState({ ...raw, updatedAt: existingRev });
    }
    const decision = evaluateCloudWriteRevision(
      existingCloudState,
      options?.expectedCloudUpdatedAt,
      options?.force,
    );
    if (decision === 'conflict' && existingCloudState) {
      return { status: 'conflict', cloudState: existingCloudState };
    }
    const baseUpdatedAt = clean.updatedAt > 0 ? clean.updatedAt : Date.now();
    const nextClientUpdatedAt = Math.floor(
      existingCloudState && existingCloudState.updatedAt >= baseUpdatedAt
        ? existingCloudState.updatedAt + 1
        : baseUpdatedAt,
    );
    tx.set(ref, {
      schemaVersion: 2,
      guideSlug: GUIDE_SLUG,
      checked: clean.checked,
      preferences: clean.preferences,
      notes: clean.notes,
      lastVisitedStopId: clean.lastVisitedStopId ?? '',
      clientUpdatedAt: nextClientUpdatedAt,
      updatedAt: handles.fsMod.serverTimestamp(),
    });
    return { status: 'saved', cloudUpdatedAt: nextClientUpdatedAt };
  });
}
