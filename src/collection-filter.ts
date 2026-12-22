import { nextTreatment } from './cards';
import type { Card, Rarity } from './types';

export const CATEGORY_FILTERS = ['All', 'Gods', 'Heroes', 'Creatures', 'Relics & Places'] as const;
export type CategoryFilter = (typeof CATEGORY_FILTERS)[number];
export const STATUSES = ['all', 'owned', 'missing'] as const;
export type Status = (typeof STATUSES)[number];
export const SORTS = ['number', 'name', 'rarity', 'copies', 'treatment'] as const;
export type Sort = (typeof SORTS)[number];

export interface CollectionQuery {
  category: CategoryFilter;
  status: Status;
  query: string;
  sort: Sort;
}

const RARITY_RANK: Record<Rarity, number> = { Common: 0, Uncommon: 1, Rare: 2, Epic: 3, Legendary: 4 };

function matchesCategory(c: Card, category: CategoryFilter): boolean {
  if (category === 'All') return true;
  if (category === 'Relics & Places') return c.category === 'Relics' || c.category === 'Places';
  return c.category === category;
}

/** Copies still needed for the next treatment. Fully upgraded cards come after those, undiscovered ones last. */
function copiesToGo(count: number, rarity: Rarity): number {
  if (!count) return Infinity;
  const next = nextTreatment(count, rarity);
  return next ? next.copies - count : Number.MAX_SAFE_INTEGER;
}

/** Filter and sort cards for the collection grid. Rarity and copies sort high-first; ties fall back to collector number. */
export function selectCards(list: Card[], owned: Record<string, number>, q: CollectionQuery): Card[] {
  const needle = q.query.trim().toLowerCase();
  const count = (c: Card) => owned[c.id] || 0;
  const out = list.filter((c) => matchesCategory(c, q.category)
    && (q.status === 'all' || (q.status === 'owned') === count(c) > 0)
    && (!needle || c.name.toLowerCase().includes(needle)));
  const byNumber = (a: Card, b: Card) => a.number - b.number;
  const cmp: Record<Sort, (a: Card, b: Card) => number> = {
    number: byNumber,
    name: (a, b) => a.name.localeCompare(b.name) || byNumber(a, b),
    rarity: (a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || byNumber(a, b),
    treatment: (a, b) => {
      const [x, y] = [copiesToGo(count(a), a.rarity), copiesToGo(count(b), b.rarity)];
      return x === y ? byNumber(a, b) : x - y;
    },
    copies: (a, b) => count(b) - count(a) || byNumber(a, b),
  };
  return out.sort(cmp[q.sort]);
}
