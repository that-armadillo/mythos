import { describe, expect, it } from 'vitest';
import { cleanSave } from './cards';
import { cleanShowcase, SHOWCASE_SIZE, togglePin } from './showcase';

describe('showcase', () => {
  it('keeps only owned, real, distinct ids, capped at the showcase size', () => {
    const owned = { zeus: 1, hera: 2, athena: 1, apollo: 1, ares: 1, hermes: 1 };
    expect(cleanShowcase(['zeus', 'zeus', 'fake', 'hades', 7, 'hera'], owned)).toEqual(['zeus', 'hera']);
    expect(cleanShowcase(Object.keys(owned), owned)).toHaveLength(SHOWCASE_SIZE);
    expect(cleanShowcase('zeus', owned)).toEqual([]);
    expect(cleanSave({ owned: { zeus: 1 }, showcase: ['zeus', 'hera'] }).showcase).toEqual(['zeus']);
  });

  it('pins, unpins, and refuses a sixth card without changing anything', () => {
    const save = cleanSave({ owned: { zeus: 1, hera: 1, athena: 1, apollo: 1, ares: 1, hermes: 1 } });
    for (const id of ['zeus', 'hera', 'athena', 'apollo', 'ares']) expect(togglePin(save, id)).toBe('pinned');
    expect(togglePin(save, 'hermes')).toBe('full');
    expect(save.showcase).toHaveLength(SHOWCASE_SIZE);
    expect(togglePin(save, 'hera')).toBe('unpinned');
    expect(save.showcase).not.toContain('hera');
    expect(togglePin(save, 'hermes')).toBe('pinned');
  });
});
