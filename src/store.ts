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
