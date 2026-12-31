import type { GuideMode, GuidePreferences, GuideStateV2, PlatformMode, ThemeMode } from '../types/guide';
import { GUIDE_SLUG, STORAGE_KEY, THEME_STORAGE_KEY } from '../data/guideMeta';
import { ALL_TRACKABLES } from '../data/trackables';

export const MAX_IMPORT_BYTES = 512 * 1024;
export const MAX_NOTES_UTF8_BYTES = 16384;
export const AUTH_HINT_KEY = 'ffResonanceGuide.authHint';

const MAX_CLIENT_UPDATED_AT = 8640000000000000;
const VALID_STOP_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const VALID_TRACKABLE_IDS = new Set<string>(ALL_TRACKABLES.map((item) => item.id));
const UTF8_ENCODER = new TextEncoder();

export const DEFAULT_PREFERENCES: GuidePreferences = {
  theme: 'dark',
  platformMode: 'ps5-steam-xbox',
  guideMode: 'platinum',
  spoilerSafe: true,
};

export function utf8ByteLength(text: string): number {
  return UTF8_ENCODER.encode(text).byteLength;
}

export function clampNotesToUtf8Bytes(input: string, maxBytes = MAX_NOTES_UTF8_BYTES): string {
  if (utf8ByteLength(input) <= maxBytes) return input;
  let lo = 0;
  let hi = input.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (UTF8_ENCODER.encode(input.slice(0, mid)).byteLength <= maxBytes) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  if (lo > 0) {
    const code = input.charCodeAt(lo - 1);
    if (code >= 0xd800 && code <= 0xdbff) lo -= 1;
  }
  return input.slice(0, lo);
}

export function createEmptyState(partial?: Partial<GuidePreferences>): GuideStateV2 {
  return {
    schemaVersion: 2,
    checked: Object.create(null) as Record<string, boolean>,
    preferences: { ...DEFAULT_PREFERENCES, ...partial },
    notes: '',
    updatedAt: 0,
  };
}

export function sanitizeCheckedMap(raw: unknown): Record<string, boolean> {
  const result = Object.create(null) as Record<string, boolean>;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
  const source = raw as Record<string, unknown>;
  for (const key of Object.keys(source)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    if (!VALID_TRACKABLE_IDS.has(key)) continue;
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] === true) {
      result[key] = true;
    }
  }
  return result;
}

export function sanitizePreferences(raw: unknown): GuidePreferences {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ...DEFAULT_PREFERENCES };
  const obj = raw as Record<string, unknown>;
  const theme: ThemeMode = obj.theme === 'light' ? 'light' : 'dark';
  const platformMode: PlatformMode =
    obj.platformMode === 'switch-complete' ? 'switch-complete' : 'ps5-steam-xbox';
  const guideMode: GuideMode =
    obj.guideMode === 'story' || obj.guideMode === 'platinum' || obj.guideMode === 'true100'
      ? obj.guideMode
      : DEFAULT_PREFERENCES.guideMode;
  return {
    theme,
    platformMode,
    guideMode,
    spoilerSafe: typeof obj.spoilerSafe === 'boolean' ? obj.spoilerSafe : true,
  };
}

export function sanitizeState(raw: unknown): GuideStateV2 {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return createEmptyState();
  const obj = raw as Record<string, unknown>;
  const notesRaw = typeof obj.notes === 'string' ? obj.notes : '';
  const notes = clampNotesToUtf8Bytes(notesRaw);
  const lastVisitedStopId =
    typeof obj.lastVisitedStopId === 'string' && VALID_STOP_ID_RE.test(obj.lastVisitedStopId)
      ? obj.lastVisitedStopId
      : undefined;
  const updatedAt =
    typeof obj.updatedAt === 'number' &&
    Number.isFinite(obj.updatedAt) &&
    obj.updatedAt >= 0 &&
    obj.updatedAt <= MAX_CLIENT_UPDATED_AT
      ? Math.floor(obj.updatedAt)
      : 0;
  return {
    schemaVersion: 2,
    checked: sanitizeCheckedMap(obj.checked),
    preferences: sanitizePreferences(obj.preferences),
    notes,
    ...(lastVisitedStopId ? { lastVisitedStopId } : {}),
    updatedAt,
  };
}

export function scopedStorageKey(uid?: string | null): string {
  return uid ? `${STORAGE_KEY}:uid:${uid}` : STORAGE_KEY;
}

export function hasStoredLocalState(uid?: string | null): boolean {
  try {
    return window.localStorage.getItem(scopedStorageKey(uid)) !== null;
  } catch {
    return false;
  }
}

export function loadLocalState(uid?: string | null): GuideStateV2 {
  try {
    const raw = window.localStorage.getItem(scopedStorageKey(uid));
    if (!raw) return createEmptyState();
    return sanitizeState(JSON.parse(raw));
  } catch {
    return createEmptyState();
  }
}

export function saveLocalState(state: GuideStateV2, uid?: string | null): void {
  try {
    window.localStorage.setItem(scopedStorageKey(uid), JSON.stringify(state));
    window.localStorage.setItem(THEME_STORAGE_KEY, state.preferences.theme);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearAnonLocalState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function hasAuthSessionHint(): boolean {
  try {
    if (window.localStorage.getItem(AUTH_HINT_KEY) === '1') return true;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('firebase:authUser:')) return true;
    }
  } catch {
    // Ignore storage errors
  }
  return false;
}

export function setAuthSessionHint(active: boolean): void {
  try {
    if (active) window.localStorage.setItem(AUTH_HINT_KEY, '1');
    else window.localStorage.removeItem(AUTH_HINT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function exportStateJson(state: GuideStateV2): string {
  return JSON.stringify(
    {
      guideSlug: GUIDE_SLUG,
      exportedAt: new Date().toISOString(),
      schemaVersion: 2,
      state: sanitizeState(state),
    },
    null,
    2,
  );
}

export interface ImportResult {
  ok: boolean;
  state?: GuideStateV2;
  error?: string;
}

export function parseImportJson(rawText: string): ImportResult {
  if (utf8ByteLength(rawText) > MAX_IMPORT_BYTES) {
    return {
      ok: false,
      error: 'This backup file is too large (maximum allowed size is 512 KB).',
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'Could not read this backup file. Please choose a backup file saved by this guide.',
    };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'This backup file is not in a valid format.',
    };
  }
  const obj = parsed as Record<string, unknown>;
  if (!Object.hasOwn(obj, 'guideSlug') || typeof obj.guideSlug !== 'string') {
    return {
      ok: false,
      error: 'This backup file is missing guide information and cannot be loaded here.',
    };
  }
  if (obj.guideSlug !== GUIDE_SLUG) {
    return {
      ok: false,
      error: 'This backup file belongs to a different guide and cannot be loaded here.',
    };
  }
  if (obj.schemaVersion !== 2) {
    return {
      ok: false,
      error: 'This backup file uses an older or unsupported format and cannot be loaded.',
    };
  }
  const hasStateProp =
    Object.prototype.hasOwnProperty.call(obj, 'state') &&
    obj.state &&
    typeof obj.state === 'object' &&
    !Array.isArray(obj.state);
  const candidate = hasStateProp ? obj.state : obj;
  const candObj = candidate as Record<string, unknown>;
  if (candObj.schemaVersion !== 2) {
    return {
      ok: false,
      error: 'This backup file uses an older or unsupported format and cannot be loaded.',
    };
  }
  if (
    !Object.prototype.hasOwnProperty.call(candObj, 'checked') ||
    candObj.checked === null ||
    typeof candObj.checked !== 'object' ||
    Array.isArray(candObj.checked)
  ) {
    return {
      ok: false,
      error: 'This backup file is missing your saved checklist progress.',
    };
  }
  return {
    ok: true,
    state: sanitizeState({ ...candObj, updatedAt: Date.now() }),
  };
}
