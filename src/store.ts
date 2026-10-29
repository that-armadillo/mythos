import { cleanSave } from './cards';
import type { Save } from './types';

// Kept from version 1 so existing collections still load.
export const STORAGE_KEY = 'pantheon.collection.v1';

export const store: { save: Save; storageFailed: boolean } = { save: cleanSave(null), storageFailed: false };

try {
  store.save = cleanSave(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
} catch {
  store.storageFailed = true;
}

export function persist(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store.save));
    store.storageFailed = false;
    document.querySelector('#save-warning')?.remove();
  } catch {
    store.storageFailed = true;
    showSaveWarning();
  }
}

export function showSaveWarning(): void {
  if (document.querySelector('#save-warning')) return;
  const banner = document.createElement('div');
  banner.id = 'save-warning';
  banner.className = 'save-warning';
  banner.setAttribute('role', 'alert');
  banner.textContent = 'Local saving is unavailable. Progress will last only while this page stays open.';
  document.querySelector('.site-header')?.after(banner);
}

export function hasUnfinishedPack(): boolean {
  return !!store.save.pack?.some((p) => !p.result);
}

/** The save as a downloadable JSON string, tagged so imports can recognise it. */
export function exportSave(save: Save): string {
  return JSON.stringify({ app: 'mythos', ...save }, null, 2);
}

/** Parse an exported (or raw localStorage) save. Returns null if the text is not a save file. */
export function parseImport(text: string): Save | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const owned = (raw as { owned?: unknown }).owned;
  if (!owned || typeof owned !== 'object' || Array.isArray(owned)) return null;
  return cleanSave(raw);
}
