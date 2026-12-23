import { cardLabel, getCard } from './cards';
import { cardHTML } from './card-view';
import { showCardInCollection } from './collection';
import { $, $$, progress } from './dom';
import { choiceAvailable, emptyProgress, getScene, getStory, isUnlocked, stories } from './stories';
import { collectMilestones } from './rewards';
import { persist, store } from './store';
import { cardSymbol } from './symbols';
import type { Story, StoryProgress } from './types';

const cardName = (id: string) => cardLabel(getCard(id));

/** A small card tag: gold with a tick when owned, dimmed when not. */
function chip(id: string): string {
  const have = !!store.save.owned[id];
  return `<span class="card-chip ${have ? 'have' : 'missing'}"><span class="chip-art">${cardSymbol(getCard(id))}</span>${cardName(id)}<span class="sr-only">${have ? ' (owned)' : ' (not owned)'}</span></span>`;
}

const anyOf = (ids: string[]) => ids.map(chip).join('<span class="chip-or">or</span>');

function progressOf(story: Story): StoryProgress {
  return (store.save.stories[story.id] ??= emptyProgress());
}

const stageCard = (id: string) => {
  const count = store.save.owned[id] || 0;
  return `<div class="story-card">${cardHTML(getCard(id), count, { hidden: !count })}</div>`;
};

// ---- Stories list ----

function storyPanel(story: Story): string {
  const owned = store.save.owned;
  const p = progressOf(story);
  const unlocked = isUnlocked(story, owned);
  const have = story.core.filter((id) => owned[id]).length;
  const scene = p.scene ? getScene(story, p.scene) : undefined;
  const inProgress = !!scene && !scene.ending;
  const action = inProgress ? 'Continue' : p.completed ? 'Replay' : 'Play';
  const found = `${p.endings.length} of ${story.endings.length} endings found`;
  const cardsHTML = story.core.map((id) => (owned[id]
    ? stageCard(id)
    : `<button class="story-card story-card-missing" data-card="${id}" aria-label="${cardName(id)}, not yet discovered. View in collection.">${stageCard(id)}</button>`)).join('');
  return `<article class="story-panel ${unlocked ? '' : 'is-locked'}">`
    + `<div class="story-panel-cards">${cardsHTML}</div>`
    + `<div class="story-panel-info">`
    + `<span class="edition-label">${unlocked ? (p.seen ? 'STORY' : 'STORY · NEW') : 'LOCKED STORY'}</span>`
    + `<h2>${story.title}</h2><p>${story.premise}</p>`
    + `<div class="set-facts"><span>${have} of ${story.core.length} core cards</span>${unlocked ? `<span>${found}</span>` : ''}</div>`
    + (unlocked ? `<button class="primary" data-play="${story.id}">${action}</button>` : '<p class="story-hint">Collect the missing cards to unlock this story.</p>')
    + `</div></article>`;
}

export function storiesScreen(): void {
  $('#main').innerHTML = `<section class="stories-screen"><div class="sets-heading"><span class="edition-label">MYTHOS</span><h1>Stories</h1>`
    + `<p class="intro">Collect a myth’s cards to play through its story. Other cards you own open new choices and endings.</p></div>`
    + `<div class="story-list">${stories.map(storyPanel).join('')}</div></section>`;
  $$('[data-play]').forEach((b) => (b.onclick = () => {
    const story = getStory(b.dataset.play!)!;
    const p = progressOf(story);
    const scene = p.scene ? getScene(story, p.scene) : undefined;
    if (!scene || scene.ending) p.scene = story.start;
    persist();
    location.hash = `story/${story.id}`;
  }));
  $$('[data-card]').forEach((b) => (b.onclick = () => showCardInCollection(b.dataset.card!)));
  // The New mark shows once per unlock; clear it after this visit.
  let changed = false;
  for (const story of stories) {
    const p = progressOf(story);
    if (isUnlocked(story, store.save.owned) && !p.seen) { p.seen = true; changed = true; }
  }
  if (changed) persist();
  progress();
}

// ---- Playing a story ----

function needsHTML(needs: string[][]): string {
  return needs.length ? needs.map(anyOf).join('<span class="chip-and">and</span>') : '<span class="chip-none">No special cards needed</span>';
}

function endingsHTML(story: Story, p: StoryProgress, current: string): string {
  return `<ul class="story-endings">${story.endings.map((e) => (p.endings.includes(e.id)
    ? `<li class="found ${e.id === current ? 'current' : ''}"><span class="ending-state">${e.id === current ? '\u2605 You got this ending' : '\u2713 Found'}</span><strong>${e.title}</strong></li>`
    : `<li><span class="ending-state">Not found yet</span><strong>${e.hint}</strong><span class="ending-needs"><span class="req-label">Helped by</span>${needsHTML(e.needs)}</span></li>`)).join('')}</ul>`;
}

/** Render a story scene. Returns false if the story is unknown or still locked. */
export function storyScreen(id: string): boolean {
  const story = getStory(id);
  if (!story || !isUnlocked(story, store.save.owned)) return false;
  const p = progressOf(story);
  const scene = (p.scene && getScene(story, p.scene)) || getScene(story, story.start)!;
  const owned = store.save.owned;

  const choices = (scene.choices ?? []).map((c, i) => {
    if (!c.requires) return `<button class="story-choice" data-choice="${i}"><span class="choice-label">${c.label}</span></button>`;
    if (choiceAvailable(c, owned)) {
      const using = c.requires.filter((id) => owned[id]);
      return `<button class="story-choice has-card" data-choice="${i}"><span class="choice-label">${c.label}</span><span class="choice-req"><span class="req-label">Your card</span>${using.map(chip).join('')}</span></button>`;
    }
    return `<button class="story-choice is-locked" disabled aria-disabled="true"><span class="choice-label">${c.label}</span><span class="choice-req"><span class="req-label">\u{1F512} Needs</span>${anyOf(c.requires)}</span></button>`;
  }).join('');
  const ended = scene.ending
    ? `<div class="story-end"><span class="edition-label">THE END</span>`
      + `<h2>You reached \u201C${story.endings.find((e) => e.id === scene.ending)!.title}\u201D</h2>`
      + `<p class="story-end-count">${p.endings.length} of ${story.endings.length} endings found${p.endings.length === story.endings.length ? ' \u00b7 all found' : ''}</p>${endingsHTML(story, p, scene.ending)}`
      + `<div class="pack-actions"><button class="primary" id="story-replay">${p.endings.length === story.endings.length ? 'Replay' : 'Replay to find<i> another ending</i>'}</button><a class="collection-link" href="#stories">Back to Stories</a></div></div>`
    : '';

  $('#main').innerHTML = `<section class="story-screen">`
    + `<div class="story-top"><a href="#stories">← Stories</a><span>${story.title}</span><span>${p.endings.length} / ${story.endings.length} endings</span></div>`
    + `<div class="story-scene"><div class="story-stage">${(scene.cards ?? []).map(stageCard).join('')}</div>`
    + `<h1 tabindex="-1">${scene.title}</h1>${scene.text.map((t) => `<p>${t}</p>`).join('')}`
    + (choices ? `<div class="story-choices">${choices}</div>` : '')
    + ended
    + (scene.lore ? `<details class="story-lore"><summary>Lore</summary><p>${scene.lore}</p></details>` : '')
    + `</div></section>`;

  $$('[data-choice]').forEach((b) => (b.onclick = () => {
    const next = getScene(story, scene.choices![Number(b.dataset.choice)].next);
    if (!next) return;
    p.scene = next.id;
    if (next.ending) {
      p.completed = true;
      if (!p.endings.includes(next.ending)) p.endings.push(next.ending);
    }
    persist();
    collectMilestones();
    progress();
    storyScreen(id);
    window.scrollTo(0, 0);
  }));
  const replay = document.querySelector<HTMLButtonElement>('#story-replay');
  if (replay) replay.onclick = () => {
    p.scene = story.start;
    persist();
    storyScreen(id);
    window.scrollTo(0, 0);
  };
  $('.story-scene h1').focus({ preventScroll: true });
  progress();
  return true;
}
