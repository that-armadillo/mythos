import { addCopy, cards, getCard, latestSetId, makePack, PACK_SIZE, setName, sets } from './cards';
import { stories } from './stories';
import type { Card, PackSlot, Rarity, Save } from './types';

export const CURRENCY = 'Drachmae';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const FREE_PACK_HOURS = 6;
/** Special packs rotate in slots of this many days and are on offer for the first LIVE_DAYS of each slot. */
export const SLOT_DAYS = 4;
export const LIVE_DAYS = 2;

/** Drachmae paid for a card you already own. */
export const DUPLICATE_VALUE: Record<Rarity, number> = { Common: 3, Uncommon: 6, Rare: 15, Epic: 40, Legendary: 100 };
export const TIER_REWARD: Record<Rarity, number> = { Common: 50, Uncommon: 100, Rare: 200, Epic: 300, Legendary: 500 };
/** Drachmae to buy a card you don't own yet. About what the standard packs to find it would cost for a Legendary, less for the others. */
export const CARD_PRICE: Record<Rarity, number> = { Common: 200, Uncommon: 300, Rare: 600, Epic: 1000, Legendary: 2000 };
export const CATEGORY_REWARD = 250;
/** Small categories pay this much per card instead, up to CATEGORY_REWARD. */
export const CATEGORY_REWARD_PER_CARD = 50;
export const STORY_REWARD = 150;

export interface PackDef {
  id: string;
  name: string;
  blurb: string;
  price: number;
  setId: string;
  accepts?: (card: Card) => boolean;
  guarantee?: Rarity;
}

export const standardPack = (setId = latestSetId): PackDef => ({
  id: 'standard',
  name: 'Standard pack',
  blurb: 'Five cards from the full set.',
  price: 100,
  setId,
});

export const premiumPack = (setId = latestSetId): PackDef => ({
  id: 'premium',
  name: 'Premium pack',
  blurb: 'Five cards, one of them guaranteed Epic or better.',
  price: 250,
  setId,
  guarantee: 'Epic',
});

export const SPECIAL_PRICE = 150;

/** Every themed pack that can come around, from every set: one per card category and one per story. Themes too small to fill a pack with different cards are left out. */
export function specialPacks(): PackDef[] {
  return sets.flatMap(({ id: setId, name: setTitle }) => {
    const inSet = cards.filter((c) => c.setId === setId);
    const theme = (id: string, name: string, blurb: string, accepts: (c: Card) => boolean): PackDef[] =>
      inSet.filter(accepts).length < PACK_SIZE ? [] : [{ id: `${setId}-${id}`, name, blurb, price: SPECIAL_PRICE, setId, accepts }];
    const categories = [...new Set(inSet.map((c) => c.category))];
    return [
      ...categories.flatMap((category) => theme(`category-${category.toLowerCase()}`, `${category} pack`, `Five cards, all ${category} from ${setTitle}.`, (c) => c.category === category)),
      ...stories.flatMap((story) => {
        const ids = new Set([...story.core, ...story.supporting]);
        return theme(`story-${story.id}`, `${story.title} pack`, 'Five cards drawn only from this story’s cast.', (c) => ids.has(c.id));
      }),
    ];
  });
}

/** Deterministic PRNG so every player sees the same offer at the same time. */
function mulberry32(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(ids: string[], cycle: number): string[] {
  const random = mulberry32(cycle * 7919 + 17);
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The pack id on offer in a slot. Every pack comes round once per cycle, and none repeats back to back. */
function slotOffer(ids: string[], slot: number): string {
  const n = ids.length;
  const cycle = Math.floor(slot / n);
  const order = shuffled(ids, cycle);
  if (cycle > 0 && n > 1) {
    const prev = shuffled(ids, cycle - 1);
    if (order[0] === prev[n - 1]) [order[0], order[1]] = [order[1], order[0]];
  }
  return order[slot % n];
}

export interface SpecialOffer {
  def: PackDef;
  endsAt: number;
}

export function activeSpecial(now = Date.now()): SpecialOffer | null {
  const defs = specialPacks();
  if (!defs.length) return null;
  const length = SLOT_DAYS * DAY;
  const slot = Math.floor(now / length);
  const endsAt = slot * length + LIVE_DAYS * DAY;
  if (now >= endsAt) return null;
  const id = slotOffer(defs.map((d) => d.id), slot);
  return { def: defs.find((d) => d.id === id)!, endsAt };
}

/** When the next special pack goes on offer (or now, if one is). */
export function nextSpecialAt(now = Date.now()): number {
  const length = SLOT_DAYS * DAY;
  const slot = Math.floor(now / length);
  return now < slot * length + LIVE_DAYS * DAY ? now : (slot + 1) * length;
}

export const freePackReadyAt = (save: Save) => save.lastFree + FREE_PACK_HOURS * HOUR;
export const freePackReady = (save: Save, now = Date.now()) => now >= freePackReadyAt(save);

/** Charge for a pack. Returns false, and changes nothing, if the wallet can't cover it. */
export function pay(save: Save, price: number): boolean {
  if (price > save.wallet) return false;
  save.wallet -= price;
  return true;
}

/** Pays out the duplicate value of a card that was already owned. Returns the amount. */
export function payDuplicate(save: Save, cardId: string): number {
  const value = DUPLICATE_VALUE[getCard(cardId).rarity];
  save.wallet += value;
  return value;
}

/** Buys the first copy of a missing card. Returns false, and changes nothing, if it is already owned or the wallet can't cover it. */
export function buyCard(save: Save, cardId: string): boolean {
  if (save.owned[cardId] || !pay(save, CARD_PRICE[getCard(cardId).rarity])) return false;
  save.owned = addCopy(save.owned, cardId).owned;
  return true;
}

export const drawPack = (def: PackDef, random = Math.random): PackSlot[] => makePack(random, def.setId, { accepts: def.accepts, guarantee: def.guarantee });

export interface Milestone {
  id: string;
  label: string;
  reward: number;
  /** How many steps (cards, or 1 for a story) the milestone takes. */
  goal: number;
  have: (save: Save) => number;
}

const cardGoal = (group: Card[]) => ({ goal: group.length, have: (s: Save) => group.filter((c) => s.owned[c.id]).length });

const isMet = (m: Milestone, save: Save) => m.have(save) >= m.goal;

export function milestones(): Milestone[] {
  const out: Milestone[] = [];
  const setIds = [...new Set(cards.map((c) => c.setId))];
  for (const setId of setIds) {
    const inSet = cards.filter((c) => c.setId === setId);
    for (const rarity of Object.keys(TIER_REWARD) as Rarity[]) {
      const group = inSet.filter((c) => c.rarity === rarity);
      if (group.length) out.push({ id: `tier:${setId}:${rarity}`, label: `All ${rarity} cards in ${setName(setId)}`, reward: TIER_REWARD[rarity], ...cardGoal(group) });
    }
    for (const category of [...new Set(inSet.map((c) => c.category))]) {
      const group = inSet.filter((c) => c.category === category);
      out.push({ id: `category:${setId}:${category}`, label: `All ${category} in ${setName(setId)}`, reward: Math.min(CATEGORY_REWARD, group.length * CATEGORY_REWARD_PER_CARD), ...cardGoal(group) });
    }
  }
  for (const story of stories) out.push({ id: `story:${story.id}`, label: `Finish ${story.title}`, reward: STORY_REWARD, goal: 1, have: (s) => (s.stories[story.id]?.completed ? 1 : 0) });
  return out;
}

/** Pays every milestone that is now met and not yet paid. Returns what was paid. */
export function claimMilestones(save: Save): Milestone[] {
  const paid = milestones().filter((m) => !save.claims[m.id] && isMet(m, save));
  for (const m of paid) {
    save.claims[m.id] = true;
    save.wallet += m.reward;
  }
  return paid;
}

export interface MilestoneProgress extends Milestone {
  count: number;
  claimed: boolean;
}

/** Every milestone with its progress: fewest steps left first, paid ones last. */
export function milestoneProgress(save: Save): MilestoneProgress[] {
  return milestones()
    .map((m) => ({ ...m, count: m.have(save), claimed: !!save.claims[m.id] }))
    .sort((a, b) => Number(a.claimed) - Number(b.claimed) || (a.goal - a.count) - (b.goal - b.count));
}

export function formatWait(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${minutes % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}
