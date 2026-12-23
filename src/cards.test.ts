import { describe, expect, it } from 'vitest';
import { addCopy, cardLabel, cards, cleanSave, copyResult, latestSetId, makePack, nextTreatment, PACK_SIZE, pullCard, setComplete, sets, setsCompletedByPack, STARTING_WALLET, treatment, TREATMENT_COPIES, weights } from './cards';
import { cardSymbol } from './symbols';
import type { Rarity } from './types';

/** A fake random source returning the given values in order. */
const sequence = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

describe('card data', () => {
  it('has unique ids and sequential numbers', () => {
    expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);
  });

  it('labels a card with its subtitle only when another card shares its name', () => {
    const [a, b] = cards;
    const variant = { ...a, id: `${a.id}-variant`, subtitle: 'Another Tale' };
    expect(cardLabel(a, [a, b])).toBe(a.name);
    expect(cardLabel(a, [a, b, variant])).toBe(`${a.name}, ${a.subtitle}`);
    expect(cardLabel(variant, [a, b, variant])).toBe(`${a.name}, Another Tale`);
  });

  it('has the same size and rarity tiers in every set', () => {
    const tiers = { Common: 12, Uncommon: 8, Rare: 8, Epic: 5, Legendary: 3 };
    for (const set of sets) {
      for (const [rarity, n] of Object.entries(tiers)) expect(cards.filter((c) => c.setId === set.id && c.rarity === rarity)).toHaveLength(n);
    }
  });

  it('renders artwork for every card', () => {
    for (const c of cards) expect(cardSymbol(c)).toMatch(/<svg[^>]*>.+<\/svg>/s);
  });
});

describe('pull odds', () => {
  it('weights sum to 100%', () => {
    expect(Object.values(weights).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it('maps the random roll onto rarity bands', () => {
    // Bands: Common [0,42), Uncommon [42,72), Rare [72,89), Epic [89,97), Legendary [97,100)
    const cases: [number, Rarity][] = [[0, 'Common'], [0.419, 'Common'], [0.42, 'Uncommon'], [0.72, 'Rare'], [0.89, 'Epic'], [0.97, 'Legendary'], [0.9999, 'Legendary']];
    for (const [roll, rarity] of cases) expect(pullCard(sequence(roll, 0)).rarity).toBe(rarity);
  });

  it('stays in range when random returns its maximum', () => {
    expect(pullCard(sequence(0.9999999, 0.9999999))).toBeDefined();
  });

  it('picks the card within the rarity pool from the second roll', () => {
    for (const rarity of Object.keys(weights) as Rarity[]) {
      const pool = cards.filter((c) => c.setId === latestSetId && c.rarity === rarity);
      const roll = { Common: 0, Uncommon: 0.42, Rare: 0.72, Epic: 0.89, Legendary: 0.97 }[rarity];
      expect(pullCard(sequence(roll, 0)).id).toBe(pool[0].id);
      expect(pullCard(sequence(roll, 0.9999999)).id).toBe(pool[pool.length - 1].id);
    }
  });

  it('is reproducible: the same rolls make the same pack', () => {
    const rolls = [0.1, 0.5, 0.8, 0.2, 0.95, 0.3, 0.6, 0.99, 0.01, 0.7];
    expect(makePack(sequence(...rolls))).toEqual(makePack(sequence(...rolls)));
  });

  it('draws only from the requested set', () => {
    const setId = sets[0].id;
    for (const slot of makePack(Math.random, setId)) expect(cards.find((c) => c.id === slot.id)?.setId).toBe(setId);
  });

  it('makes packs of PACK_SIZE unrevealed cards', () => {
    const pack = makePack();
    expect(pack).toHaveLength(PACK_SIZE);
    expect(pack.every((p) => p.result === null)).toBe(true);
  });
});

describe('treatments', () => {
  it('unlocks at the copies set for each rarity', () => {
    expect([0, 1, 14, 15, 29, 30, 49, 50, 999].map((n) => treatment(n, 'Common'))).toEqual(
      ['Standard', 'Standard', 'Standard', 'Adorned', 'Adorned', 'Gilded', 'Gilded', 'Divine', 'Divine'],
    );
    expect([1, 2, 3, 5, 6, 9, 10].map((n) => treatment(n, 'Legendary'))).toEqual(
      ['Standard', 'Standard', 'Adorned', 'Adorned', 'Gilded', 'Gilded', 'Divine'],
    );
  });

  it('climbs within a rarity and never asks more of a rarer card', () => {
    const ladders = Object.values(TREATMENT_COPIES);
    for (const l of ladders) expect([l[0], l[0] < l[1], l[1] < l[2], l[2] < l[3]]).toEqual([1, true, true, true]);
    ladders.slice(1).forEach((l, i) => l.forEach((n, tier) => expect(n).toBeLessThanOrEqual(ladders[i][tier])));
  });

  it('reports the next treatment, or null at the top', () => {
    expect(nextTreatment(0, 'Common')?.name).toBe('Standard');
    expect(nextTreatment(14, 'Common')?.name).toBe('Adorned');
    expect(nextTreatment(50, 'Common')).toBeNull();
    expect(nextTreatment(9, 'Legendary')).toMatchObject({ name: 'Divine', copies: 10 });
    expect(nextTreatment(10, 'Legendary')).toBeNull();
  });

  it('flags new cards and treatment unlocks', () => {
    expect(copyResult(0, 1, 'Common')).toEqual({ before: 0, after: 1, isNew: true, treatmentUnlocked: null });
    expect(copyResult(14, 15, 'Common').treatmentUnlocked).toBe('Adorned');
    expect(copyResult(15, 16, 'Common').treatmentUnlocked).toBeNull();
    expect(copyResult(29, 30, 'Common').treatmentUnlocked).toBe('Gilded');
    expect(copyResult(49, 50, 'Common').treatmentUnlocked).toBe('Divine');
    expect(copyResult(2, 3, 'Legendary').treatmentUnlocked).toBe('Adorned');
    expect(copyResult(1, 2, 'Common').isNew).toBe(false);
  });

  it("uses the card's own rarity in addCopy", () => {
    for (const rarity of ['Common', 'Legendary'] as const) {
      const { id } = cards.find((c) => c.rarity === rarity)!;
      const at = TREATMENT_COPIES[rarity][1];
      expect(addCopy({ [id]: at - 1 }, id).result.treatmentUnlocked).toBe('Adorned');
      expect(addCopy({ [id]: at }, id).result.treatmentUnlocked).toBeNull();
    }
  });
});

describe('addCopy', () => {
  it('increments without mutating the input', () => {
    const owned = { zeus: 2 };
    const next = addCopy(owned, 'zeus');
    expect(next.owned.zeus).toBe(3);
    expect(owned.zeus).toBe(2);
    expect(next.result.isNew).toBe(false);
  });

  it('rejects unknown cards and corrupt counts', () => {
    expect(() => addCopy({}, 'not-a-card')).toThrow();
    expect(() => addCopy({ zeus: Number.MAX_SAFE_INTEGER }, 'zeus')).toThrow();
  });
});

describe('cleanSave', () => {
  it('returns an empty version 3 save for missing or junk data', () => {
    for (const raw of [null, undefined, 42, 'x', [], { owned: 'nope' }]) {
      expect(cleanSave(raw)).toEqual({ version: 3, owned: {}, pack: null, stories: {}, wallet: STARTING_WALLET, claims: {}, lastFree: 0, showcase: [], packName: null, history: [], quest: { day: '', id: '', progress: 0, claimed: false } });
    }
  });

  it('keeps only known cards with positive integer counts', () => {
    const save = cleanSave({ owned: { zeus: 3, hades: 0, apollo: -1, ares: 1.5, hermes: '4', fake: 9 } });
    expect(save.owned).toEqual({ zeus: 3 });
  });

  it('migrates a version 1 pack and recomputes results from the copy count', () => {
    const pack = [
      { id: 'zeus', result: { after: 3, isNew: true, treatmentUnlocked: 'Divine' } },
      { id: 'hades', result: null },
      { id: 'apollo' },
      { id: 'ares', result: { after: 0 } },
      { id: 'hermes', result: { after: 1 } },
    ];
    const save = cleanSave({ version: 1, owned: { zeus: 15 }, pack });
    expect(save.pack?.map((p) => p.id)).toEqual(['zeus', 'hades', 'apollo', 'ares', 'hermes']);
    expect(save.pack?.[0].result).toEqual({ before: 2, after: 3, isNew: false, treatmentUnlocked: 'Adorned' });
    expect(save.pack?.slice(1, 4).every((p) => p.result === null)).toBe(true);
    expect(save.pack?.[4].result?.isNew).toBe(true);
  });

  it('drops packs of the wrong size or with unknown cards', () => {
    expect(cleanSave({ pack: [{ id: 'zeus' }] }).pack).toBeNull();
    expect(cleanSave({ pack: Array(PACK_SIZE).fill({ id: 'fake' }) }).pack).toBeNull();
  });
});

describe('sets', () => {
  it('keeps card ids unique across sets and numbers each set from 1', () => {
    expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);
    for (const set of sets) expect(cards.filter((c) => c.setId === set.id).map((c) => c.number)).toEqual(Array.from({ length: set.cards }, (_, i) => i + 1));
  });
});

describe('set completion', () => {
  const all = Object.fromEntries(cards.map((c) => [c.id, 1]));
  it('is complete only when every card in the set is owned', () => {
    expect(setComplete(latestSetId, all)).toBe(true);
    const missing = cards.find((c) => c.setId === latestSetId)!.id;
    const { [missing]: _, ...missingOne } = all;
    expect(setComplete(latestSetId, missingOne)).toBe(false);
  });
  it('credits the pack only when it held a new card from the set', () => {
    const last = cards[cards.length - 1].id;
    const slot = (isNew: boolean) => ({ id: last, result: { before: isNew ? 0 : 1, after: isNew ? 1 : 2, isNew, treatmentUnlocked: null } });
    expect(setsCompletedByPack([slot(true)], all).map((s) => s.id)).toEqual([latestSetId]);
    expect(setsCompletedByPack([slot(false)], all)).toEqual([]);
  });
});
