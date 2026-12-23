import { judgementOfParis } from './data/stories/judgement-of-paris';
import { perseus } from './data/stories/perseus';
import { theseus } from './data/stories/theseus';
import { woodenHorse } from './data/stories/wooden-horse';
import { wrathOfAchilles } from './data/stories/wrath-of-achilles';
import type { Choice, PackSlot, Scene, Story, StoryProgress } from './types';

export const stories: Story[] = [perseus, theseus, judgementOfParis, wrathOfAchilles, woodenHorse];

export function getStory(id: string): Story | undefined {
  return stories.find((s) => s.id === id);
}

export function getScene(story: Story, id: string): Scene | undefined {
  return story.scenes.find((s) => s.id === id);
}

/** Stories a card belongs to, as a core or supporting card. */
export const storiesForCard = (cardId: string) => stories.filter((s) => s.core.includes(cardId) || s.supporting.includes(cardId));

export const isUnlocked = (story: Story, owned: Record<string, number>) => story.core.every((id) => owned[id]);

/** Locked stories that still need this card to unlock (empty once the card is owned). */
export const storiesAwaiting = (cardId: string, owned: Record<string, number>) =>
  owned[cardId] ? [] : stories.filter((s) => s.core.includes(cardId) && !isUnlocked(s, owned));

/** True when any one of the choice's required cards is owned (or none are required). */
export const choiceAvailable = (choice: Choice, owned: Record<string, number>) => !choice.requires || choice.requires.some((id) => owned[id]);

/** Stories unlocked by this pack: all core cards are owned and one of them was new in the pack. */
export function unlockedByPack(pack: PackSlot[], owned: Record<string, number>): Story[] {
  return stories.filter((s) => isUnlocked(s, owned) && pack.some((p) => p.result?.isNew && s.core.includes(p.id)));
}

export const emptyProgress = (): StoryProgress => ({ scene: null, completed: false, endings: [], seen: false });

/** Validates untrusted saved story progress; unknown stories, scenes and endings are dropped. */
export function cleanStories(raw: unknown): Record<string, StoryProgress> {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, Partial<StoryProgress> | null>;
  const out: Record<string, StoryProgress> = {};
  for (const story of stories) {
    const p = data[story.id];
    if (!p || typeof p !== 'object') continue;
    const endings = Array.isArray(p.endings) ? story.endings.map((e) => e.id).filter((id) => p.endings!.includes(id)) : [];
    out[story.id] = {
      scene: typeof p.scene === 'string' && getScene(story, p.scene) ? p.scene : null,
      completed: p.completed === true && endings.length > 0,
      endings,
      seen: p.seen === true,
    };
  }
  return out;
}
