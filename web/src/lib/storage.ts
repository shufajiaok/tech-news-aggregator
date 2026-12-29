import type { Theme } from '../types';
import { MAX_READ_IDS } from './constants';

const THEME_KEY = 'techpulse:theme';
const READ_KEY = 'techpulse:read';
const BOOKMARK_KEY = 'techpulse:bookmarks';

export function loadTheme(): Theme {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'dark' || v === 'light') return v;
  } catch {
    // localStorage unavailable
  }
  return 'light';
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // silently fail
  }
}

export function loadReadIds(): string[] {
  try {
    const raw = localStorage.getItem(READ_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((v): v is string => typeof v === 'string');
    }
  } catch {
    // silently fail
  }
  return [];
}

export function saveReadIds(ids: string[]): void {
  try {
    const capped = ids.slice(-MAX_READ_IDS);
    localStorage.setItem(READ_KEY, JSON.stringify(capped));
  } catch {
    // silently fail
  }
}

export function loadBookmarkIds(): string[] {
  try {
    const raw = localStorage.getItem(BOOKMARK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((v): v is string => typeof v === 'string');
    }
  } catch {
    // silently fail
  }
  return [];
}

export function saveBookmarkIds(ids: string[]): void {
  try {
    localStorage.setItem(BOOKMARK_KEY, JSON.stringify(ids));
  } catch {
    // silently fail
  }
}
