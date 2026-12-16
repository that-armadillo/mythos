import type { Card, PackSlot, Save } from './types';

/** Drachmae paid for finishing the daily quest. */
export const QUEST_REWARD = 50;

export interface Quest {
  id: string;
  label: string;
  goal: number;
  /** Whether one revealed card counts toward the goal. */
  counts: (card: Card, slot: PackSlot) => boolean;
}

const RANK = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];

/** Each one can be finished with the four free packs a day brings, except "Discover a new card" late in a set, when only rare cards are left. */
export const QUESTS: Quest[] = [
  { id: 'creature', label: 'Pull a Creatures card', goal: 1, counts: (c) => c.category === 'Creatures' },
  { id: 'rare', label: 'Pull a Rare or better', goal: 1, counts: (c) => RANK.indexOf(c.rarity) >= 2 },
  { id: 'new', label: 'Discover a new card', goal: 1, counts: (_, s) => !!s.result?.isNew },
  { id: 'gods', label: 'Pull 3 Gods cards', goal: 3, counts: (c) => c.category === 'Gods' },
  { id: 'cards', label: 'Reveal 10 cards', goal: 10, counts: () => true },
  { id: 'duplicates', label: 'Pull 3 cards you already own', goal: 3, counts: (_, s) => !!s.result && !s.result.isNew },
  { id: 'heroes', label: 'Pull 2 Heroes cards', goal: 2, counts: (c) => c.category === 'Heroes' },
];

/** Local calendar day, so the quest turns over at the player's midnight. */
export function dayKey(now = Date.now()): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Today's quest. Same for everyone on a given day; skips "discover" once nothing is left to discover. */
export function questFor(day: string, allOwned: boolean): Quest {
  const pool = allOwned ? QUESTS.filter((q) => q.id !== 'new') : QUESTS;
  const [y, m, d] = day.split('-').map(Number);
  const dayNumber = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
  return pool[(dayNumber * 5) % pool.length];
}

export const questById = (id: string) => QUESTS.find((q) => q.id === id)!;

/** Today's saved quest state. A new day picks its quest once, so it can't change mid-day (e.g. when the collection completes). */
export function questState(save: Save, allOwned: boolean, now = Date.now()): Save['quest'] {
  const day = dayKey(now);
  // A quest stays fixed all day, except "discover" once nothing is left to discover: it can never finish, so swap it.
  const stuck = save.quest.id === 'new' && !save.quest.claimed && allOwned;
  return save.quest.day === day && !stuck ? save.quest : { day, id: questFor(day, allOwned).id, progress: 0, claimed: false };
}

/** Count freshly revealed cards toward today's quest. Pays and returns the reward the moment it is met, else 0. */
export function advanceQuest(save: Save, revealed: { card: Card; slot: PackSlot }[], allOwned: boolean, now = Date.now()): number {
  const state = { ...questState(save, allOwned, now) };
  const quest = questById(state.id);
  if (!state.claimed) state.progress = Math.min(quest.goal, state.progress + revealed.filter((r) => quest.counts(r.card, r.slot)).length);
  let paid = 0;
  if (!state.claimed && state.progress >= quest.goal) {
    state.claimed = true;
    save.wallet += QUEST_REWARD;
    paid = QUEST_REWARD;
  }
  save.quest = state;
  return paid;
}

/** Validates untrusted saved quest state. */
export function cleanQuest(raw: unknown): Save['quest'] {
  const q = (raw && typeof raw === 'object' ? raw : {}) as Partial<Save['quest']>;
  const known = typeof q.id === 'string' && QUESTS.some((x) => x.id === q.id);
  const day = known && typeof q.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(q.day) ? q.day : '';
  if (!day) return { day: '', id: '', progress: 0, claimed: false };
  const progress = typeof q.progress === 'number' && Number.isSafeInteger(q.progress) && q.progress >= 0 ? Math.min(q.progress, 100) : 0;
  return { day, id: q.id as string, progress, claimed: q.claimed === true };
}
