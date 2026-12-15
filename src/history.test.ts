import { describe, expect, it } from 'vitest';
import { cleanSave, getCard, PACK_SIZE } from './cards';
import { HISTORY_SIZE, recordPack } from './history';

const slot = (id: string, isNew: boolean | null) => ({ id, result: isNew === null ? null : { before: isNew ? 0 : 1, after: isNew ? 1 : 2, isNew, treatmentUnlocked: null } });
const ids = ['zeus', 'hera', 'athena', 'apollo', 'ares'].slice(0, PACK_SIZE);

describe('pack history', () => {
  it('records nothing until every card is revealed', () => {
    const save = cleanSave(null);
    save.pack = ids.map((id, i) => slot(id, i === 0 ? null : true));
    expect(recordPack(save)).toBe(false);
    expect(save.history).toEqual([]);
  });

  it('records a finished pack with its name and new cards, newest first, capped', () => {
    const save = cleanSave(null);
    save.pack = ids.map((id, i) => slot(id, i % 2 === 0));
    save.packName = 'Premium pack';
    for (let n = 0; n < HISTORY_SIZE + 3; n++) recordPack(save, n);
    expect(save.history).toHaveLength(HISTORY_SIZE);
    expect(save.history[0]).toEqual({ at: HISTORY_SIZE + 2, name: 'Premium pack', cards: ids.map((id, i) => ({ id, isNew: i % 2 === 0 })) });
    expect(getCard(save.history[0].cards[0].id).name).toBeTruthy();
  });

  it('drops malformed saved entries and keeps good ones', () => {
    const good = { at: 5, name: 'Free pack', cards: ids.map((id) => ({ id, isNew: false })) };
    const save = cleanSave({ history: [good, { at: 'x' }, { ...good, cards: [{ id: 'fake', isNew: true }] }, { ...good, name: 'x'.repeat(61) }, null], packName: 'Free pack' });
    expect(save.history).toEqual([good]);
    expect(save.packName).toBeNull(); // no pack in progress, so no name
  });
});
