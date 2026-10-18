import { olympus } from './data/olympus';
import { cleanStories } from './stories';
import type { Card, CopyResult, PackSlot, Rarity, Save, Treatment, TreatmentName } from './types';

export const PACK_SIZE = 5;

/** To add a set: import its card data and append one entry here. Card ids must be unique across sets. */
const setDefs = [{ id: 'olympus', name: 'Age of Olympus', volume: 'I', backInk: '#cbbb90', blurb: 'Gods, heroes and legends of ancient Greece.', data: olympus, latest: true }];

export const cards: Card[] = setDefs.flatMap((set) => set.data.map((c, i) => ({ ...c, setId: set.id, number: i + 1 })));

export const setSize = (setId: string) => cards.filter((c) => c.setId === setId).length;

export const sets = setDefs.map(({ data, ...set }) => ({ ...set, cards: data.length }));

export const setInfo = (setId: string) => sets.find((s) => s.id === setId)!;

export const setName = (setId: string) => setInfo(setId).name;

/** Splits a set name before its last word, for two-line titles: "Age of" / "Olympus". */
export const splitName = (name: string): [string, string] => {
  const i = name.lastIndexOf(' ');
  return [name.slice(0, i + 1).trim(), name.slice(i + 1)];
};

export const latestSetId = sets.find((s) => s.latest)!.id;

const byId = new Map(cards.map((c) => [c.id, c]));

export function getCard(id: string): Card {
  const card = byId.get(id);
  if (!card) throw new Error(`Unknown card: ${id}`);
  return card;
}

/** Percent chance per card slot; must sum to 100. */
export const weights: Record<Rarity, number> = { Common: 42, Uncommon: 30, Rare: 17, Epic: 8, Legendary: 3 };

export const treatments: Treatment[] = [
  { name: 'Standard', copies: 1, description: 'A clean frame with engraved symbols.' },
  { name: 'Adorned', copies: 15, description: 'Engraved frame lines and Greek key decoration.' },
  { name: 'Gilded', copies: 30, description: 'A gilded frame with metallic detailing.' },
  { name: 'Divine', copies: 50, description: 'An elaborate precious-metal frame, radiant engraving and a subtle shimmer.' },
];

export function treatment(count: number): TreatmentName {
  return treatments.findLast((t) => count >= t.copies)?.name ?? 'Standard';
}

export function nextTreatment(count: number): Treatment | null {
  return treatments.find((t) => count < t.copies) ?? null;
}

export function copyResult(before: number, after: number): CopyResult {
  return {
    before,
    after,
    isNew: before === 0,
    treatmentUnlocked: treatment(after) !== treatment(before) ? treatment(after) : null,
  };
}

export function pullCard(random = Math.random, setId = latestSetId): Card {
  let n = random() * 100;
  for (const [rarity, weight] of Object.entries(weights) as [Rarity, number][]) {
    n -= weight;
    if (n < 0) {
      const pool = cards.filter((c) => c.setId === setId && c.rarity === rarity);
      return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
    }
  }
  return cards.find((c) => c.setId === setId)!;
}

export function makePack(random = Math.random, setId = latestSetId): PackSlot[] {
  return Array.from({ length: PACK_SIZE }, () => ({ id: pullCard(random, setId).id, result: null }));
}

export function addCopy(owned: Record<string, number>, id: string): { owned: Record<string, number>; result: CopyResult } {
  getCard(id);
  const before = owned[id] || 0;
  if (!Number.isSafeInteger(before) || before >= Number.MAX_SAFE_INTEGER) throw new Error('Invalid copy count');
  const after = before + 1;
  return { owned: { ...owned, [id]: after }, result: copyResult(before, after) };
}

/** Validates untrusted saved data (localStorage) and migrates version 1 saves. */
export function cleanSave(raw: unknown): Save {
  const data = (raw ?? {}) as { owned?: Record<string, unknown>; pack?: unknown; stories?: unknown };
  const owned: Record<string, number> = {};
  for (const c of cards) {
    const n = data.owned?.[c.id];
    if (typeof n === 'number' && Number.isSafeInteger(n) && n > 0) owned[c.id] = n;
  }
  let pack: PackSlot[] | null = null;
  const rawPack = data.pack as { id?: unknown; result?: { after?: unknown } | null }[] | undefined;
  if (Array.isArray(rawPack) && rawPack.length === PACK_SIZE && rawPack.every((p) => typeof p?.id === 'string' && byId.has(p.id))) {
    pack = rawPack.map((p) => {
      const after = p.result?.after;
      return {
        id: p.id as string,
        result: typeof after === 'number' && Number.isSafeInteger(after) && after > 0 ? copyResult(after - 1, after) : null,
      };
    });
  }
  return { version: 2, owned, pack, stories: cleanStories(data.stories) };
}
