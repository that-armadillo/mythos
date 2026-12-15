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
    expect(questState(save, at(2026, 5, day + 1))).toEqual({ day: dayKey(at(2026, 5, day + 1)), progress: 0, claimed: false });
  });

  it('cleans junk saved state', () => {
    expect(cleanQuest(null)).toEqual({ day: '', progress: 0, claimed: false });
    expect(cleanQuest({ day: 'yesterday', progress: 3, claimed: true })).toEqual({ day: '', progress: 0, claimed: false });
    expect(cleanQuest({ day: '2026-01-02', progress: -1, claimed: 'yes' })).toEqual({ day: '2026-01-02', progress: 0, claimed: false });
    expect(cleanQuest({ day: '2026-01-02', progress: 2, claimed: true })).toEqual({ day: '2026-01-02', progress: 2, claimed: true });
  });
});
