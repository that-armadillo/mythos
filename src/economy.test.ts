import { describe, expect, it } from 'vitest';
import { cards, cleanSave, getCard, latestSetId, makePack, PACK_SIZE, pullCard, STARTING_WALLET } from './cards';
import { activeSpecial, buyCard, CARD_PRICE, claimMilestones, DUPLICATE_VALUE, freePackReady, LIVE_DAYS, milestoneProgress, milestones, nextSpecialAt, pay, payDuplicate, premiumPack, SLOT_DAYS, specialPacks, drawPack } from './economy';
import { stories } from './stories';

const DAY = 86_400_000;
const sequence = (...rolls: number[]) => { let i = 0; return () => rolls[i++ % rolls.length]; };

describe('wallet', () => {
  it('starts new and migrated saves with the starting wallet', () => {
    expect(cleanSave(null).wallet).toBe(STARTING_WALLET);
    expect(cleanSave({ version: 2, owned: {} }).wallet).toBe(STARTING_WALLET);
  });

  it('keeps a valid wallet and rejects junk', () => {
    expect(cleanSave({ wallet: 42 }).wallet).toBe(42);
    for (const wallet of [-1, 1.5, '9', NaN, null]) expect(cleanSave({ wallet }).wallet).toBe(STARTING_WALLET);
  });

  it('pays only when affordable', () => {
    const save = cleanSave({ wallet: 100 });
    expect(pay(save, 150)).toBe(false);
    expect(save.wallet).toBe(100);
    expect(pay(save, 100)).toBe(true);
    expect(save.wallet).toBe(0);
  });

  it('pays duplicates by rarity', () => {
    const save = cleanSave({ wallet: 0 });
    for (const c of cards) {
      save.wallet = 0;
      expect(payDuplicate(save, c.id)).toBe(DUPLICATE_VALUE[c.rarity]);
    }
  });

  it('ranks duplicate values by rarity', () => {
    const v = Object.values(DUPLICATE_VALUE);
    expect([...v].sort((a, b) => a - b)).toEqual(v);
  });
});

describe('free pack', () => {
  it('is ready when never taken, then waits', () => {
    const save = cleanSave(null);
    expect(freePackReady(save, Date.now())).toBe(true);
    save.lastFree = 1_000_000;
    expect(freePackReady(save, 1_000_000 + 1000)).toBe(false);
    expect(freePackReady(save, 1_000_000 + 9 * 3_600_000)).toBe(true);
  });
});

describe('milestones', () => {
  it('has unique ids', () => {
    const ids = milestones().map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('pays a rarity tier once', () => {
    const save = cleanSave({ wallet: 0 });
    const legendary = cards.filter((c) => c.setId === latestSetId && c.rarity === 'Legendary');
    for (const c of legendary) save.owned[c.id] = 1;
    const paid = claimMilestones(save);
    expect(paid.map((m) => m.id)).toContain(`tier:${latestSetId}:Legendary`);
    const total = paid.reduce((s, m) => s + m.reward, 0);
    expect(save.wallet).toBe(total);
    expect(claimMilestones(save)).toEqual([]);
    expect(save.wallet).toBe(total);
  });

  it('pays a story completion', () => {
    const save = cleanSave({ wallet: 0 });
    save.stories[stories[0].id] = { scene: null, completed: true, endings: ['x'], seen: true };
    expect(claimMilestones(save).map((m) => m.id)).toContain(`story:${stories[0].id}`);
  });

  it('pays a category once every card in it is owned', () => {
    const save = cleanSave({ wallet: 0 });
    const heroes = cards.filter((c) => c.setId === latestSetId && c.category === 'Heroes');
    heroes.slice(1).forEach((c) => (save.owned[c.id] = 1));
    expect(claimMilestones(save).map((m) => m.id)).not.toContain(`category:${latestSetId}:Heroes`);
    save.owned[heroes[0].id] = 1;
    expect(claimMilestones(save).map((m) => m.id)).toContain(`category:${latestSetId}:Heroes`);
  });

  it('pays small categories per card, up to the full reward', () => {
    const reward = (id: string) => milestones().find((m) => m.id === id)?.reward;
    expect(reward('category:troy:Places')).toBe(100);
    expect(reward('category:troy:Relics')).toBe(200);
    expect(reward('category:troy:Heroes')).toBe(250);
    expect(reward('category:olympus:Places')).toBe(250);
  });

  it('reports progress, closest first and paid ones last', () => {
    const save = cleanSave({ wallet: 0 });
    const legendary = cards.filter((c) => c.setId === latestSetId && c.rarity === 'Legendary');
    legendary.forEach((c) => (save.owned[c.id] = 2));
    claimMilestones(save);
    const list = milestoneProgress(save);
    expect(list).toHaveLength(milestones().length);
    expect(list.at(-1)).toMatchObject({ id: `tier:${latestSetId}:Legendary`, count: legendary.length, goal: legendary.length, claimed: true });
    const left = list.filter((m) => !m.claimed).map((m) => m.goal - m.count);
    expect(left).toEqual([...left].sort((a, b) => a - b));
  });

  it('survives a save round trip without paying twice', () => {
    const save = cleanSave({ wallet: 0 });
    cards.forEach((c) => (save.owned[c.id] = 1));
    claimMilestones(save);
    const again = cleanSave(JSON.parse(JSON.stringify(save)));
    expect(claimMilestones(again)).toEqual([]);
  });
});

describe('buying a missing card', () => {
  const card = cards.find((c) => c.rarity === 'Legendary')!;
  const price = CARD_PRICE.Legendary;

  it('charges the price and adds one copy', () => {
    const save = cleanSave({ wallet: price + 5 });
    expect(buyCard(save, card.id)).toBe(true);
    expect(save.owned).toEqual({ [card.id]: 1 });
    expect(save.wallet).toBe(5);
  });

  it('changes nothing when the wallet is short or the card is owned', () => {
    const poor = cleanSave({ wallet: price - 1 });
    expect(buyCard(poor, card.id)).toBe(false);
    expect([poor.owned, poor.wallet]).toEqual([{}, price - 1]);
    const has = cleanSave({ wallet: price, owned: { [card.id]: 1 } });
    expect(buyCard(has, card.id)).toBe(false);
    expect([has.owned[card.id], has.wallet]).toEqual([1, price]);
  });

  it('never pays back more than it cost: price stays above the duplicate value', () => {
    for (const r of Object.keys(CARD_PRICE) as (keyof typeof CARD_PRICE)[]) expect(CARD_PRICE[r]).toBeGreaterThan(DUPLICATE_VALUE[r]);
  });
});

describe('special packs', () => {
  it('offers every pack over a cycle, with no back-to-back repeats', () => {
    const n = specialPacks().length;
    const slots = Array.from({ length: n * 5 }, (_, i) => activeSpecial(i * SLOT_DAYS * DAY)!.def.id);
    for (let c = 0; c < 5; c++) expect(new Set(slots.slice(c * n, (c + 1) * n)).size).toBe(n);
    slots.slice(1).forEach((id, i) => expect(id).not.toBe(slots[i]));
  });

  it('is on offer only for the live part of a slot', () => {
    const start = 100 * SLOT_DAYS * DAY;
    expect(activeSpecial(start + 1)).not.toBeNull();
    expect(activeSpecial(start + LIVE_DAYS * DAY - 1)).not.toBeNull();
    expect(activeSpecial(start + LIVE_DAYS * DAY)).toBeNull();
    expect(nextSpecialAt(start + LIVE_DAYS * DAY)).toBe(start + SLOT_DAYS * DAY);
    expect(nextSpecialAt(start + 5)).toBe(start + 5);
  });

  it('has enough different cards in its set to fill every pack', () => {
    for (const def of specialPacks()) expect(cards.filter((c) => c.setId === def.setId && def.accepts!(c)).length).toBeGreaterThanOrEqual(PACK_SIZE);
  });

  it('offers each story pack only from the set its cast belongs to', () => {
    const storyPacks = specialPacks().map((d) => d.id).filter((id) => id.includes('-story-'));
    expect(storyPacks).toEqual(['olympus-story-perseus', 'olympus-story-theseus', 'troy-story-judgement-of-paris', 'troy-story-wrath-of-achilles', 'troy-story-wooden-horse']);
  });

  it('only draws cards that fit the pack', () => {
    for (const def of specialPacks()) {
      for (const slot of drawPack(def)) expect(def.accepts!(getCard(slot.id))).toBe(true);
    }
  });
});

describe('pull options', () => {
  it('guarantees an Epic or better slot in a premium pack', () => {
    for (let i = 0; i < 200; i++) {
      const pack = drawPack(premiumPack());
      expect(pack.some((s) => ['Epic', 'Legendary'].includes(getCard(s.id).rarity))).toBe(true);
    }
  });

  it('draws Epic or Legendary when forced', () => {
    for (let i = 0; i < 100; i++) expect(['Epic', 'Legendary']).toContain(pullCard(Math.random, latestSetId, { atLeast: 'Epic' }).rarity);
  });

  it('scales odds across the rarities a pool has', () => {
    const only = cards.filter((c) => c.setId === latestSetId && (c.rarity === 'Common' || c.rarity === 'Legendary'));
    const accepts = (c: { id: string }) => only.some((o) => o.id === c.id);
    // Common 42 vs Legendary 3: a roll of 0.95 lands in Legendary once rescaled to 45.
    expect(pullCard(sequence(0.95, 0), latestSetId, { accepts }).rarity).toBe('Legendary');
    expect(pullCard(sequence(0.1, 0), latestSetId, { accepts }).rarity).toBe('Common');
  });

  it('falls back to the whole pool if nothing meets the floor', () => {
    const common = (c: { rarity: string }) => c.rarity === 'Common';
    expect(pullCard(Math.random, latestSetId, { accepts: common, atLeast: 'Epic' }).rarity).toBe('Common');
  });

  it('keeps plain packs unchanged', () => {
    const rolls = [0.1, 0.5, 0.3, 0.2, 0.9, 0.4, 0.7, 0.05, 0.6, 0.35];
    expect(makePack(sequence(...rolls)).length).toBe(5);
  });
});
