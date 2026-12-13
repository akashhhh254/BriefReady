import type { AnalysisRecord } from '../types/analysis.js';

const STORAGE_KEY = 'briefready:analyses:v1';
const THEME_KEY = 'briefready-theme';
export const MAX_STORED_ANALYSES = 12;

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAnalysisRecord(value: unknown): value is AnalysisRecord {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.createdAt === 'string' &&
    typeof value.input === 'string' &&
    isRecord(value.analysis) &&
    isRecord(value.validation) &&
    isRecord(value.meta)
  );
}

/**
 * Recent analyses live only in sessionStorage: they survive a page refresh but
 * are cleared when the browser tab closes. BriefReady does not persist data on
 * the server.
 */
export function loadAnalyses(): AnalysisRecord[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isAnalysisRecord).slice(0, MAX_STORED_ANALYSES);
  } catch {
    return [];
  }
}

export function saveAnalyses(records: AnalysisRecord[]): void {
  if (!isBrowser()) return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(records.slice(0, MAX_STORED_ANALYSES)),
    );
  } catch {
    // Storage may be unavailable (private mode/quota). The app still works in memory.
  }
}

export function createRecordId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `analysis-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function loadTheme(): 'light' | 'dark' | null {
  if (!isBrowser()) return null;
  try {
    const value = window.localStorage.getItem(THEME_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Theme preference is a convenience, not a requirement.
  }
}
