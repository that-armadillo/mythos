import { describe, expect, it } from 'vitest';
import { cleanSave, getCard } from './cards';
import { advanceQuest, cleanQuest, dayKey, QUEST_REWARD, questFor, QUESTS, questState } from './quests';

import type { PackSlot } from './types';

const reveal = (id: string, isNew = false) => {
  const slot: PackSlot = { id, result: { before: isNew ? 0 : 1, after: isNew ? 1 : 2, isNew, treatmentUnlocked: null } };
  return { card: getCard(id), slot };
};
/** A time on a given local day, at noon. */
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

describe('daily quest', () => {
  it('uses the local calendar day and gives a different quest each day of the week', () => {
    expect(dayKey(at(2026, 3, 9, 23))).toBe('2026-03-09');
    expect(dayKey(at(2026, 3, 10, 0))).toBe('2026-03-10');
    const week = Array.from({ length: QUESTS.length }, (_, i) => questFor(dayKey(at(2026, 3, 1 + i)), false).id);
    expect(new Set(week).size).toBe(QUESTS.length);
  });

  it('never asks for a discovery once everything is owned', () => {
    for (let d = 1; d <= 28; d++) expect(questFor(dayKey(at(2026, 2, d)), true).id).not.toBe('new');
  });

  it('pays once when the goal is met, and starts over the next day', () => {
    const save = cleanSave({ wallet: 0 });
    const day = Array.from({ length: 7 }, (_, i) => i + 1).find((d) => questFor(dayKey(at(2026, 5, d)), false).id === 'cards')!;
    const now = at(2026, 5, day);
    const five = ['zeus', 'hera', 'medusa', 'perseus', 'hydra'].map((id) => reveal(id));
    expect(advanceQuest(save, five, false, now)).toBe(0);
    expect(save.quest.progress).toBe(5);
    expect(advanceQuest(save, five, false, now)).toBe(QUEST_REWARD);
    expect(advanceQuest(save, five, false, now)).toBe(0);
    expect(save.wallet).toBe(QUEST_REWARD);
    const next = at(2026, 5, day + 1);
    expect(questState(save, false, next)).toEqual({ day: dayKey(next), id: questFor(dayKey(next), false).id, progress: 0, claimed: false });
  });

  it('keeps the same quest all day, even when the collection completes mid-day', () => {
    // Find a day where dropping "discover" from the pool would pick a different quest.
    const day = Array.from({ length: 28 }, (_, i) => dayKey(at(2026, 2, i + 1))).find((d) => questFor(d, false).id !== questFor(d, true).id)!;
    const [y, m, d] = day.split('-').map(Number);
    const now = at(y, m, d);
    const save = cleanSave(null);
    advanceQuest(save, [], false, now);
    const started = { ...save.quest };
    expect(questState(save, true, now)).toEqual(started);
    advanceQuest(save, [], true, now);
    expect(save.quest).toEqual(started);
  });

  it('swaps an unfinished "discover" quest once the collection is complete', () => {
    const day = Array.from({ length: 28 }, (_, i) => dayKey(at(2026, 2, i + 1))).find((d) => questFor(d, false).id === 'new')!;
    const [y, m, d] = day.split('-').map(Number);
    const now = at(y, m, d);
    const save = cleanSave(null);
    advanceQuest(save, [], false, now);
    expect(save.quest.id).toBe('new');
    const swapped = questState(save, true, now);
    expect(swapped.id).not.toBe('new');
    expect(swapped.day).toBe(day);
  });

  it('cleans junk saved state', () => {
    const none = { day: '', id: '', progress: 0, claimed: false };
    expect(cleanQuest(null)).toEqual(none);
    expect(cleanQuest({ day: 'yesterday', id: 'gods', progress: 3, claimed: true })).toEqual(none);
    expect(cleanQuest({ day: '2026-01-02', id: 'fake', progress: 2 })).toEqual(none);
    expect(cleanQuest({ day: '2026-01-02', id: 'gods', progress: -1, claimed: 'yes' })).toEqual({ day: '2026-01-02', id: 'gods', progress: 0, claimed: false });
    expect(cleanQuest({ day: '2026-01-02', id: 'gods', progress: 2, claimed: true })).toEqual({ day: '2026-01-02', id: 'gods', progress: 2, claimed: true });
  });
});
