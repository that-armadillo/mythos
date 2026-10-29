import { describe, expect, it } from 'vitest';
import { cards, cleanSave } from './cards';
import { exportSave, parseImport } from './store';

describe('save export/import', () => {
  const id = cards[0].id;

  it('round-trips a save', () => {
    const save = { ...cleanSave(null), owned: { [id]: 3 } };
    expect(parseImport(exportSave(save))).toEqual(save);
  });

  it('accepts a raw localStorage save', () => {
    const raw = JSON.stringify({ version: 2, owned: { [id]: 1 }, pack: null, stories: {} });
    expect(parseImport(raw)?.owned).toEqual({ [id]: 1 });
  });

  it('drops unknown cards and bad counts', () => {
    const raw = JSON.stringify({ owned: { [id]: 2, nope: 5, [cards[1].id]: -1 } });
    expect(parseImport(raw)?.owned).toEqual({ [id]: 2 });
  });

  it.each(['', 'not json', 'null', '[]', '{}', '{"owned":[]}', '"x"'])('rejects %j', (text) => {
    expect(parseImport(text)).toBeNull();
  });
});
