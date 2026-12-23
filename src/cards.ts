import { olympus } from './data/olympus';
import { troy } from './data/troy';
import { cleanHistory } from './history';
import { cleanQuest } from './quests';
import { cleanShowcase } from './showcase';
import { cleanStories } from './stories';
import type { SymbolName } from './symbols';
import type { Card, CardData, CopyResult, PackSlot, Rarity, Save, Treatment, TreatmentName } from './types';

export const PACK_SIZE = 5;
/** PACK_SIZE spelled out, for copy like "Five cards". */
export const PACK_SIZE_WORD = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][PACK_SIZE - 1] ?? String(PACK_SIZE);
/** Drachmae a new or reset save starts with. */
export const STARTING_WALLET = 300;

interface SetDef {
  id: string;
  name: string;
  volume: string;
  /** Ink colour on the card back. */
  backInk: string;
  /** Emblem on the pack wrapper. */
  seal: SymbolName;
  culture: string;
  blurb: string;
  data: CardData[];
  latest?: boolean;
}

/** To add a set: import its card data and append one entry here. Card ids must be unique across sets. */
const setDefs: SetDef[] = [
  { id: 'olympus', name: 'Age of Olympus', volume: 'I', backInk: '#cbbb90', seal: 'bolt', culture: 'Greek', blurb: 'Gods, heroes and legends of ancient Greece.', data: olympus },
  { id: 'troy', name: 'The Trojan War', volume: 'II', backInk: '#e0a878', seal: 'shield', culture: 'Greek', blurb: 'Ten years of siege, one wooden horse. The heroes on both sides of the walls.', data: troy, latest: true },
];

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

/** True when every card in every set is owned. */
export const ownsEverything = (owned: Record<string, number>) => cards.every((c) => owned[c.id] > 0);

/** True when every card in the set is owned. */
export const setComplete = (setId: string, owned: Record<string, number>) => cards.every((c) => c.setId !== setId || owned[c.id] > 0);

/** Sets this pack finished: complete now, and the pack holds a new card from the set. */
export const setsCompletedByPack = (pack: PackSlot[], owned: Record<string, number>) =>
  sets.filter((s) => setComplete(s.id, owned) && pack.some((p) => p.result?.isNew && getCard(p.id).setId === s.id));

const byId = new Map(cards.map((c) => [c.id, c]));

export function getCard(id: string): Card {
  const card = byId.get(id);
  if (!card) throw new Error(`Unknown card: ${id}`);
  return card;
}

/** True when another card has the same name, so the name alone is ambiguous. */
export const sharesName = (c: Card, all: Card[] = cards) => all.some((o) => o.id !== c.id && o.name === c.name);

/** Card name for places that show no subtitle. Adds it when another card shares the name: "Achilles, Wrath at Troy". */
export const cardLabel = (c: Card, all: Card[] = cards) =>
  sharesName(c, all) ? `${c.name}, ${c.subtitle}` : c.name;

/** Percent chance per card slot; must sum to 100. */
export const weights: Record<Rarity, number> = { Common: 42, Uncommon: 30, Rare: 17, Epic: 8, Legendary: 3 };

/** Copies needed for Standard, Adorned, Gilded and Divine. Rarer cards need fewer, so each tier takes a similar number of packs. */
export const TREATMENT_COPIES: Record<Rarity, [number, number, number, number]> = {
  Common: [1, 15, 30, 50],
  Uncommon: [1, 12, 25, 40],
  Rare: [1, 8, 16, 25],
  Epic: [1, 5, 10, 15],
  Legendary: [1, 3, 6, 10],
};

const treatmentStyles: Omit<Treatment, 'copies'>[] = [
  { name: 'Standard', description: 'A clean frame with engraved symbols.' },
  { name: 'Adorned', description: 'Engraved frame lines and Greek key decoration.' },
  { name: 'Gilded', description: 'A gilded frame with metallic detailing.' },
  { name: 'Divine', description: 'An elaborate precious-metal frame, radiant engraving and a subtle shimmer.' },
];

/** The treatment ladder for a rarity, lowest first. */
export const treatmentsFor = (rarity: Rarity): Treatment[] => treatmentStyles.map((t, i) => ({ ...t, copies: TREATMENT_COPIES[rarity][i] }));

export function treatment(count: number, rarity: Rarity): TreatmentName {
  return treatmentsFor(rarity).findLast((t) => count >= t.copies)?.name ?? 'Standard';
}

export function nextTreatment(count: number, rarity: Rarity): Treatment | null {
  return treatmentsFor(rarity).find((t) => count < t.copies) ?? null;
}

export function copyResult(before: number, after: number, rarity: Rarity): CopyResult {
  return {
    before,
    after,
    isNew: before === 0,
    treatmentUnlocked: treatment(after, rarity) !== treatment(before, rarity) ? treatment(after, rarity) : null,
  };
}

export interface PullOptions {
  /** Only draw cards that pass this filter. */
  accepts?: (card: Card) => boolean;
  /** Only draw cards of at least this rarity (ignored if the pool has none). */
  atLeast?: Rarity;
}

const rarityOrder = Object.keys(weights) as Rarity[];

/** Draw one card. Rarities the pool lacks are skipped and the remaining odds scale up to fill 100%. */
export function pullCard(random = Math.random, setId = latestSetId, { accepts, atLeast }: PullOptions = {}): Card {
  const inSet = cards.filter((c) => c.setId === setId && (!accepts || accepts(c)));
  const floor = atLeast ? rarityOrder.indexOf(atLeast) : 0;
  let pool = inSet.filter((c) => rarityOrder.indexOf(c.rarity) >= floor);
  if (!pool.length) pool = inSet;
  if (!pool.length) return cards.find((c) => c.setId === setId)!;
  const rarities = rarityOrder.filter((r) => pool.some((c) => c.rarity === r));
  let n = random() * rarities.reduce((sum, r) => sum + weights[r], 0);
  for (const rarity of rarities) {
    n -= weights[rarity];
    if (n < 0) return pickFrom(pool.filter((c) => c.rarity === rarity), random);
  }
  return pickFrom(pool.filter((c) => c.rarity === rarities[rarities.length - 1]), random);
}

const pickFrom = (pool: Card[], random: () => number) => pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];

export interface PackOptions extends PullOptions {
  /** One random slot is drawn at least this rarity. */
  guarantee?: Rarity;
}

export function makePack(random = Math.random, setId = latestSetId, { guarantee, ...pull }: PackOptions = {}): PackSlot[] {
  const slots = Array.from({ length: PACK_SIZE }, () => ({ id: pullCard(random, setId, pull).id, result: null }));
  if (guarantee) {
    const at = Math.min(PACK_SIZE - 1, Math.floor(random() * PACK_SIZE));
    if (rarityOrder.indexOf(getCard(slots[at].id).rarity) < rarityOrder.indexOf(guarantee)) slots[at] = { id: pullCard(random, setId, { ...pull, atLeast: guarantee }).id, result: null };
  }
  return slots;
}

export function addCopy(owned: Record<string, number>, id: string): { owned: Record<string, number>; result: CopyResult } {
  const { rarity } = getCard(id);
  const before = owned[id] || 0;
  if (!Number.isSafeInteger(before) || before >= Number.MAX_SAFE_INTEGER) throw new Error('Invalid copy count');
  const after = before + 1;
  return { owned: { ...owned, [id]: after }, result: copyResult(before, after, rarity) };
}

/** Validates untrusted saved data (localStorage) and migrates older saves. */
export function cleanSave(raw: unknown): Save {
  const data = (raw ?? {}) as { owned?: Record<string, unknown>; pack?: unknown; stories?: unknown; wallet?: unknown; claims?: unknown; lastFree?: unknown; showcase?: unknown; packName?: unknown; history?: unknown; quest?: unknown };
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
        result: typeof after === 'number' && Number.isSafeInteger(after) && after > 0 ? copyResult(after - 1, after, getCard(p.id as string).rarity) : null,
      };
    });
  }
  const count = (v: unknown) => (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : null);
  const claims: Record<string, true> = {};
  if (data.claims && typeof data.claims === 'object') {
    for (const [id, v] of Object.entries(data.claims).slice(0, 200)) if (v === true && id.length <= 80) claims[id] = true;
  }
  return { version: 3, owned, pack, stories: cleanStories(data.stories), wallet: count(data.wallet) ?? STARTING_WALLET, claims, lastFree: count(data.lastFree) ?? 0, showcase: cleanShowcase(data.showcase, owned),
    packName: pack && typeof data.packName === 'string' && data.packName.length <= 60 ? data.packName : null,
    history: cleanHistory(data.history, (id) => byId.has(id), PACK_SIZE),
    quest: cleanQuest(data.quest),
  };
}
