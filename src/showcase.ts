import type { Save } from './types';

/** Cards a player can pin to the Home showcase. */
export const SHOWCASE_SIZE = 5;

/** Keeps only real, owned, distinct card ids, at most SHOWCASE_SIZE. */
export function cleanShowcase(raw: unknown, owned: Record<string, number>): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((id): id is string => typeof id === 'string' && owned[id] > 0))].slice(0, SHOWCASE_SIZE);
}

/** Pin or unpin a card. Returns 'full' and changes nothing when the showcase has no room. */
export function togglePin(save: Save, id: string): 'pinned' | 'unpinned' | 'full' {
  if (save.showcase.includes(id)) {
    save.showcase = save.showcase.filter((x) => x !== id);
    return 'unpinned';
  }
  if (save.showcase.length >= SHOWCASE_SIZE || !save.owned[id]) return 'full';
  save.showcase = [...save.showcase, id];
  return 'pinned';
}
