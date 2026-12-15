import type { PackRecord, Save } from './types';

/** How many finished packs the history keeps. */
export const HISTORY_SIZE = 20;

/** Validates untrusted saved history: well-formed entries with real cards, newest first, capped. */
export function cleanHistory(raw: unknown, isCard: (id: string) => boolean, packSize: number): PackRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: PackRecord[] = [];
  for (const e of raw.slice(0, HISTORY_SIZE) as Partial<PackRecord>[]) {
    if (!e || typeof e.at !== 'number' || !Number.isFinite(e.at) || typeof e.name !== 'string' || e.name.length > 60) continue;
    if (!Array.isArray(e.cards) || e.cards.length !== packSize) continue;
    if (!e.cards.every((c) => c && typeof c.id === 'string' && isCard(c.id) && typeof c.isNew === 'boolean')) continue;
    out.push({ at: e.at, name: e.name, cards: e.cards.map(({ id, isNew }) => ({ id, isNew })) });
  }
  return out;
}

/** Adds the current pack to history once all of it is revealed. Returns true if it was recorded. */
export function recordPack(save: Save, now = Date.now()): boolean {
  const pack = save.pack;
  if (!pack || !pack.every((p) => p.result)) return false;
  const entry: PackRecord = { at: now, name: save.packName ?? 'Pack', cards: pack.map((p) => ({ id: p.id, isNew: !!p.result?.isNew })) };
  save.history = [entry, ...save.history].slice(0, HISTORY_SIZE);
  return true;
}
