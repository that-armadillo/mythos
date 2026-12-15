import { describe, expect, it } from 'vitest';
import { cards, cleanSave } from './cards';
import { choiceAvailable, getScene, isUnlocked, stories, storiesAwaiting, unlockedByPack } from './stories';

const cardIds = new Set(cards.map((c) => c.id));

/** Scene ids reachable from the start, following only choices available with these owned cards. */
function reachable(story: (typeof stories)[number], owned: Record<string, number>): Set<string> {
  const seen = new Set<string>();
  const queue = [story.start];
  while (queue.length) {
    const scene = getScene(story, queue.pop()!);
    if (!scene || seen.has(scene.id)) continue;
    seen.add(scene.id);
    for (const c of scene.choices ?? []) if (choiceAvailable(c, owned)) queue.push(c.next);
  }
  return seen;
}

const all = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, 1]));

describe.each(stories)('story $id', (story) => {
  const ids = story.scenes.map((s) => s.id);

  it('has unique scene ids and a real start scene', () => {
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(story.start);
  });

  it('references only real cards', () => {
    const used = [...story.core, ...story.supporting, ...story.scenes.flatMap((s) => [...(s.cards ?? []), ...(s.choices ?? []).flatMap((c) => c.requires ?? [])])];
    for (const id of used) expect(cardIds.has(id), id).toBe(true);
  });

  it('lists real cards in each ending\'s needs', () => {
    const own = new Set([...story.core, ...story.supporting]);
    for (const e of story.endings) for (const id of e.needs.flat()) expect(own.has(id), `${e.id}: ${id}`).toBe(true);
  });

  it('can reach each ending with exactly the cards it needs plus the core', () => {
    for (const e of story.endings) {
      const owned = all([...story.core, ...e.needs.map((group) => group[0])]);
      const seen = reachable(story, owned);
      expect(story.scenes.some((s) => s.ending === e.id && seen.has(s.id)), e.id).toBe(true);
    }
  });

  it('only gates choices on its own cards', () => {
    const own = new Set([...story.core, ...story.supporting]);
    for (const c of story.scenes.flatMap((s) => s.choices ?? [])) for (const id of c.requires ?? []) expect(own.has(id), id).toBe(true);
  });

  it('shows every card a choice needs on that scene\'s stage', () => {
    for (const s of story.scenes) for (const c of s.choices ?? []) for (const id of c.requires ?? []) expect(s.cards ?? [], `${s.id}: ${id}`).toContain(id);
  });

  it('links every choice to a real scene', () => {
    for (const c of story.scenes.flatMap((s) => s.choices ?? [])) expect(ids, c.label).toContain(c.next);
  });

  it('gives every scene either choices or an ending', () => {
    for (const s of story.scenes) expect(!!s.ending !== !!s.choices?.length, s.id).toBe(true);
    for (const s of story.scenes) if (s.ending) expect(story.endings.map((e) => e.id)).toContain(s.ending);
  });

  it('reaches every scene and every ending when all cards are owned', () => {
    const seen = reachable(story, all(cards.map((c) => c.id)));
    expect([...seen].sort()).toEqual([...ids].sort());
  });

  it('can be finished with only the core cards', () => {
    const seen = reachable(story, all(story.core));
    expect(story.scenes.some((s) => s.ending && seen.has(s.id))).toBe(true);
    // Never stuck: each scene reached with core cards only has an available choice or is an ending.
    for (const id of seen) {
      const s = getScene(story, id)!;
      expect(s.ending || s.choices!.some((c) => choiceAvailable(c, all(story.core))), id).toBeTruthy();
    }
  });

  it('is unlocked by its core cards only', () => {
    expect(isUnlocked(story, all(story.core))).toBe(true);
    for (const id of story.core) expect(isUnlocked(story, all(story.core.filter((c) => c !== id)))).toBe(false);
  });
});

describe('unlockedByPack', () => {
  const [story] = stories;
  const slot = (id: string, isNew: boolean) => ({ id, result: { before: 0, after: 1, isNew, treatmentUnlocked: null } });

  it('reports a story only when a core card arrived new and the core is complete', () => {
    const owned = all(story.core);
    expect(unlockedByPack([slot(story.core[0], true)], owned)).toEqual([story]);
    expect(unlockedByPack([slot(story.core[0], false)], owned)).toEqual([]);
    expect(unlockedByPack([slot(story.core[0], true)], all(story.core.slice(1)))).toEqual([]);
  });
});

describe('cleanSave story progress', () => {
  const [story] = stories;

  it('keeps valid progress and drops unknown stories, scenes and endings', () => {
    const save = cleanSave({
      stories: {
        [story.id]: { scene: story.start, completed: true, endings: [story.endings[0].id, 'fake'], seen: true },
        fake: { scene: 'x', completed: true, endings: ['a'], seen: true },
      },
    });
    expect(save.stories).toEqual({ [story.id]: { scene: story.start, completed: true, endings: [story.endings[0].id], seen: true } });
  });

  it('resets a scene that no longer exists and ignores completed without endings', () => {
    const save = cleanSave({ stories: { [story.id]: { scene: 'gone', completed: true, endings: [], seen: 'yes' } } });
    expect(save.stories[story.id]).toEqual({ scene: null, completed: false, endings: [], seen: false });
  });

  it('loads old saves with no story data', () => {
    expect(cleanSave({ version: 2, owned: { zeus: 1 }, pack: null }).stories).toEqual({});
  });
});

describe('storiesAwaiting', () => {
  it('lists locked stories that need a missing core card, and nothing once it is owned', () => {
    const story = stories[0];
    const [first, ...rest] = story.core;
    const owned = Object.fromEntries(rest.map((id) => [id, 1]));
    expect(storiesAwaiting(first, owned).map((s) => s.id)).toContain(story.id);
    expect(storiesAwaiting(first, { ...owned, [first]: 1 })).toEqual([]);
  });
});
