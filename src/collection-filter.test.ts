import { describe, expect, it } from 'vitest';
import { cards } from './cards';
import { selectCards } from './collection-filter';
import type { CollectionQuery } from './collection-filter';

const base: CollectionQuery = { category: 'All', status: 'all', query: '', sort: 'number' };
const owned = { [cards[0].id]: 1, [cards[2].id]: 4 };

describe('selectCards', () => {
  it('keeps everything in collector order by default', () => {
    expect(selectCards(cards, owned, base).map((c) => c.id)).toEqual([...cards].sort((a, b) => a.number - b.number).map((c) => c.id));
  });

  it('splits owned and missing', () => {
    const have = selectCards(cards, owned, { ...base, status: 'owned' });
    const lack = selectCards(cards, owned, { ...base, status: 'missing' });
    expect(have.map((c) => c.id).sort()).toEqual([cards[0].id, cards[2].id].sort());
    expect(have.length + lack.length).toBe(cards.length);
  });

  it('searches by name, ignoring case and spaces at the edges', () => {
    const name = cards[5].name;
    const hit = selectCards(cards, owned, { ...base, query: `  ${name.toUpperCase()} ` });
    expect(hit.map((c) => c.id)).toContain(cards[5].id);
    expect(hit.every((c) => c.name.toLowerCase().includes(name.toLowerCase()))).toBe(true);
  });

  it('sorts by copies, high first', () => {
    expect(selectCards(cards, owned, { ...base, sort: 'copies' }).slice(0, 2).map((c) => c.id)).toEqual([cards[2].id, cards[0].id]);
  });

  it('sorts by next treatment: fewest copies to go, then fully upgraded, then undiscovered', () => {
    const commons = cards.filter((c) => c.rarity === 'Common');
    const legendary = cards.find((c) => c.rarity === 'Legendary')!;
    const counts = { [commons[0].id]: 5, [commons[1].id]: 60, [commons[2].id]: 14, [commons[3].id]: 28, [legendary.id]: 7 };
    const out = selectCards(cards, counts, { ...base, sort: 'treatment' }).map((c) => c.id);
    expect(out.slice(0, 5)).toEqual([commons[2].id, commons[3].id, legendary.id, commons[0].id, commons[1].id]);
  });

  it('sorts by rarity, rarest first', () => {
    const out = selectCards(cards, owned, { ...base, sort: 'rarity' });
    expect(out[0].rarity).toBe('Legendary');
    expect(out.at(-1)!.rarity).toBe('Common');
  });

  it('sorts by name', () => {
    const names = selectCards(cards, owned, { ...base, sort: 'name' }).map((c) => c.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it('merges Relics and Places', () => {
    const out = selectCards(cards, owned, { ...base, category: 'Relics & Places' });
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((c) => c.category === 'Relics' || c.category === 'Places')).toBe(true);
  });
});
