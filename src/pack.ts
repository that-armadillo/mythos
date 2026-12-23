import { addCopy, cardLabel, ownsEverything, setsCompletedByPack, getCard, nextTreatment, PACK_SIZE, PACK_SIZE_WORD, latestSetId, setInfo, setName, splitName } from './cards';
import { unlockedByPack } from './stories';
import { cardHTML } from './card-view';
import { $, $$, $maybe, progress, reducedMotion, toast } from './dom';
import { CURRENCY, DUPLICATE_VALUE, drawPack, freePackReady, pay, payDuplicate, standardPack, type PackDef } from './economy';
import { recordPack } from './history';
import { advanceQuest, QUEST_REWARD } from './quests';
import { collectMilestones } from './rewards';
import { navigate } from './router';
import { hasUnfinishedPack, persist, store } from './store';
import { symbol } from './symbols';
import type { PackSlot } from './types';

const LAST = PACK_SIZE - 1;

/** Below this width the pack is shown as a tap-through stack instead of a row. */
export const compactPack = window.matchMedia('(max-width: 1200px)');

interface Opening { done: Promise<void>; resolve: () => void; timer?: ReturnType<typeof setTimeout>; torn?: boolean }
interface StackTransition { outgoing: HTMLElement; incoming: HTMLElement | null; resolve: () => void; timer: ReturnType<typeof setTimeout> }
interface AutoReveal { cancelled: boolean; done: Promise<void> }

export let opening: Opening | null = null;
export let autoRevealing: AutoReveal | null = null;
let stackTransition: StackTransition | null = null;
let packCompletion: ReturnType<typeof setTimeout> | undefined;
let stackIndex = Math.max(0, store.save.pack?.findIndex((p) => !p.result) ?? 0);
let swipedUntil = 0;

/** True when this page load found a pack left half-open by an earlier visit; shown until the next reveal. */
let resumeNotice = hasUnfinishedPack();

const busy = () => !!(opening || stackTransition || autoRevealing);

/** The set of the pack in progress, else the latest set. */
const packSetId = () => (store.save.pack ? getCard(store.save.pack[0].id).setId : latestSetId);
const packSetName = () => setName(packSetId());

/** `shiny` marks a completed set; only Home and Packs pass it, so the tear animation keeps the plain foil. */
export function wrapperHTML(setId = packSetId(), shiny = false): string {
  return `<div class="pack-display set-${setId}${shiny ? ' is-complete' : ''}" role="img" aria-label="Sealed ${setName(setId)} booster pack${shiny ? ', set complete' : ''}"><div class="wrapper-face"><span class="wrapper-brand">MYTHOS</span><div class="seal">${symbol(setInfo(setId).seal).replace('0 0 100 105', '12 0 84 101')}</div><h2>${splitName(setInfo(setId).name).join(' <br>').toUpperCase()}</h2><div class="pack-rule"></div><span class="wrapper-edition">VOL. ${setInfo(setId).volume}${shiny ? ' · COMPLETE' : ''}</span></div><span class="wrapper-notch" aria-hidden="true"></span></div>`;
}

// ---- Opening animation ----

export function cancelOpening(): void {
  if (!opening) return;
  clearTimeout(opening.timer);
  const done = opening.resolve;
  opening = null;
  done();
}

function finishOpening(): void {
  if (!opening) return;
  const done = opening.resolve;
  opening = null;
  const screen = $maybe('.is-opening');
  if (screen) {
    screen.classList.remove('is-opening', 'is-torn');
    screen.removeAttribute('aria-busy');
    announcePull('Pack opened.');
    screen.querySelector('.opening-overlay')?.remove();
    screen.querySelectorAll<HTMLButtonElement>('button:disabled').forEach((b) => (b.disabled = false));
    if (compactPack.matches !== screen.classList.contains('stack-screen')) packScreen();
    else updateStackControls();
    focusPackCard();
  }
  done();
}

/** Finish the rip (the strip flies off and the cards deal in), then end the opening. */
export function completeTear(): void {
  if (!opening || opening.torn) return;
  opening.torn = true;
  const screen = $maybe('.is-opening');
  screen?.classList.add('is-torn');
  screen?.querySelector<HTMLElement>('.opening-wrapper')?.classList.remove('dragging');
  screen?.querySelector<HTMLElement>('.opening-wrapper')?.style.setProperty('--tear', '1');
  opening.timer = setTimeout(finishOpening, 1800);
}

function bindTear(): void {
  const wrapper = $('.opening-wrapper');
  const strip = $('.foil-tear');
  const set = (p: number) => wrapper.style.setProperty('--tear', String(p));
  let drag: { x: number; p: number } | null = null;
  const progressAt = (e: PointerEvent) => Math.min(1, Math.max(0, (e.clientX - drag!.x) / strip.getBoundingClientRect().width));
  strip.onpointerdown = (e) => {
    if (e.button !== 0 || opening?.torn) return;
    drag = { x: e.clientX, p: 0 };
    strip.setPointerCapture(e.pointerId);
    wrapper.classList.add('dragging');
  };
  strip.onpointermove = (e) => {
    if (!drag) return;
    drag.p = progressAt(e);
    set(drag.p);
    // Mouse users open as soon as they pass the threshold; touch waits for release.
    if (e.pointerType === 'mouse' && drag.p >= 0.85) {
      drag = null;
      completeTear();
    }
  };
  strip.onpointerup = strip.onpointercancel = (e) => {
    if (!drag) return;
    const p = e.type === 'pointerup' ? progressAt(e) : 0;
    drag = null;
    wrapper.classList.remove('dragging');
    if (p >= 0.85) completeTear();
    else set(0);
  };
  strip.onkeydown = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    completeTear();
  };
  $('.tear-open').onclick = completeTear;
  $('.tear-open').focus({ preventScroll: true });
}

/** Open a new pack, or resume the unfinished one. Resolves when the opening ends: after the user tears the pack open, or at once with `auto`. */
export function startPack({ auto = false, setId = latestSetId, def, free = false }: { auto?: boolean; setId?: string; def?: PackDef; free?: boolean } = {}): Promise<void> {
  cancelPackCompletion();
  if (autoRevealing) return autoRevealing.done;
  if (opening) {
    if (auto) completeTear();
    return opening.done;
  }
  const isNew = !store.save.pack || store.save.pack.every((p) => p.result);
  if (isNew) {
    const order = def ?? standardPack(setId);
    const useFree = free || (!def && freePackReady(store.save));
    if (useFree) {
      if (!freePackReady(store.save)) return Promise.resolve();
      store.save.lastFree = Date.now();
    } else if (!pay(store.save, order.price)) {
      toast(`You need ${order.price - store.save.wallet} more ${CURRENCY} for that pack.`);
      return Promise.resolve();
    }
    store.save.pack = drawPack(order);
    store.save.packName = useFree ? 'Free pack' : order.name;
    stackIndex = 0;
    persist();
    if (!reducedMotion()) {
      let resolve!: () => void;
      const done = new Promise<void>((r) => (resolve = r));
      opening = { done, resolve };
    }
  } else {
    const pending = store.save.pack!.findIndex((p) => !p.result);
    stackIndex = pending < 0 ? LAST : pending;
  }
  location.hash = 'pack';
  navigate();
  if (opening) {
    if (auto) completeTear();
    return opening.done;
  }
  return Promise.resolve();
}

function openingHTML(): string {
  return `<div class="opening-overlay"><div class="opening-wrapper set-${packSetId()}"><div class="foil-body" aria-hidden="true">${wrapperHTML()}</div>`
    + `<div class="tear-piece tear-rest" aria-hidden="true"><i></i></div><div class="tear-piece tear-lift" aria-hidden="true"><i></i></div><div class="tear-light" aria-hidden="true"></div>`
    + `<div class="foil-tear" role="button" tabindex="0" aria-label="Tear open the pack"></div></div>`
    + `<div class="tear-help"><p>Drag across the top to tear open</p><button class="secondary tear-open">Tear open</button></div></div>`;
}

// ---- Pack actions (wide layout) ----

function packActionsHTML(revealed: number): string {
  return revealed === PACK_SIZE ? '' : `<button class="primary" id="reveal-all" ${opening ? 'disabled' : ''}>Reveal all cards</button>`;
}

function bindPackActions(): void {
  const button = $maybe('#reveal-all');
  if (button) button.onclick = revealAll;
}

// ---- Card stack (compact layout) ----

function stackControlsHTML(): string {
  const pack = store.save.pack!;
  const current = pack[Math.min(LAST, stackIndex)];
  const fresh = $maybe(`[data-pack-position="${stackIndex}"]`)?.classList.contains('fresh');
  const position = autoRevealing ? 'REVEALING YOUR PACK…' : `CARD ${Math.min(PACK_SIZE, stackIndex + 1)} OF ${PACK_SIZE}`;
  const revealAllButton = pack.some((p) => !p.result)
    ? `<button class="stack-reveal-all" id="stack-reveal-all" ${busy() ? 'disabled' : ''}>Reveal all cards</button>`
    : '';
  const dots = pack.map((p, i) => `<span class="stack-dot ${p.result ? 'is-revealed' : ''} ${i === stackIndex ? 'is-current' : ''}"></span>`).join('');
  return `<div class="stack-controls">`
    + `<div class="stack-feedback ${fresh ? 'fresh' : ''}">${pullInfoHTML(current)}</div>`
    + `<div class="stack-position" aria-live="polite">${position}</div>`
    + `<div class="stack-action-slot">${revealAllButton}</div>`
    + `<div class="stack-dots" role="img" aria-label="${pack.filter((p) => p.result).length} of ${PACK_SIZE} cards revealed">${dots}</div>`
    + `</div>`;
}

function bindStackControls(): void {
  const button = $maybe('#stack-reveal-all');
  if (button) button.onclick = revealAll;
}

function updateStackControls(): void {
  const controls = $maybe('.stack-controls');
  if (!controls) return;
  controls.outerHTML = stackControlsHTML();
  bindStackControls();
}

function syncStackLayers(): void {
  $maybe('.card-stack')?.style.setProperty('--stack-clearance', `${Math.max(0, LAST - stackIndex) * 6 + 3}px`);
  $$('.card-stack [data-pack-position]').forEach((item) => {
    const depth = Number(item.dataset.packPosition) - stackIndex;
    item.hidden = depth < 0;
    item.classList.toggle('stack-underlay', depth > 0);
    item.classList.toggle('stack-top', depth === 0);
    item.style.setProperty('--depth', String(Math.max(0, depth)));
    item.style.setProperty('--tilt', depth > 0 ? `${depth % 2 ? -0.6 : 0.6}deg` : '0deg');
    item.inert = depth !== 0 || !!autoRevealing;
    if (depth !== 0) item.setAttribute('aria-hidden', 'true');
    else item.removeAttribute('aria-hidden');
  });
}

export function cancelStackTransition(): void {
  if (!stackTransition) return;
  clearTimeout(stackTransition.timer);
  const t = stackTransition;
  stackTransition = null;
  t.outgoing.hidden = true;
  t.outgoing.classList.remove('stack-leaving');
  t.incoming?.classList.remove('stack-entering');
  syncStackLayers();
  t.resolve();
}

/** Discard the top card of the stack. Moving past the last card shows the recap. */
function moveStack(index: number): Promise<void> {
  const pack = store.save.pack!;
  if (opening || stackTransition || index !== stackIndex + 1 || index > PACK_SIZE || !pack[stackIndex].result) return Promise.resolve();
  const outgoing = $maybe(`[data-pack-position="${stackIndex}"]`);
  const incoming = $maybe(`[data-pack-position="${index}"]`);
  settlePull(outgoing);
  stackIndex = index;
  if (reducedMotion()) {
    syncStackLayers();
    if (index === PACK_SIZE) location.hash = 'pack-summary';
    else updateStackControls();
    return Promise.resolve();
  }
  const out = outgoing!;
  out.classList.remove('stack-top');
  out.classList.add('stack-leaving');
  out.setAttribute('aria-hidden', 'true');
  out.inert = true;
  syncStackLayers();
  out.hidden = false;
  incoming?.classList.add('stack-entering');
  let resolve!: () => void;
  const done = new Promise<void>((r) => (resolve = r));
  const timer = setTimeout(() => {
    cancelStackTransition();
    if (index === PACK_SIZE) {
      location.hash = 'pack-summary';
    } else {
      updateStackControls();
      if (!autoRevealing) focusPackCard();
    }
  }, 280);
  stackTransition = { outgoing: out, incoming, resolve, timer };
  updateStackControls();
  return done;
}

function advanceStack(): Promise<void> | undefined {
  if (busy()) return;
  return moveStack(stackIndex + 1);
}

// ---- Completion ----

export function cancelPackCompletion(): void {
  clearTimeout(packCompletion);
  packCompletion = undefined;
}

/** After the last reveal, pause briefly (longer for legendaries) and then show the recap. */
function schedulePackSummary(fresh: number[]): void {
  if (autoRevealing || packCompletion || !store.save.pack?.every((p) => p.result)) return;
  const pack = store.save.pack;
  const legendary = fresh.some((i) => getCard(pack[i].id).rarity === 'Legendary');
  packCompletion = setTimeout(() => {
    packCompletion = undefined;
    if (store.save.pack !== pack || location.hash !== '#pack' || !pack.every((p) => p.result)) return;
    if ($maybe('.stack-screen') && stackIndex === LAST) moveStack(PACK_SIZE);
    else location.hash = 'pack-summary';
  }, legendary ? 2400 : 1200);
}

export function cancelAutoReveal(): void {
  if (!autoRevealing) return;
  autoRevealing.cancelled = true;
  autoRevealing = null;
}

/** Stop every pending timer and animation, e.g. before leaving the page or replacing the save. */
export function cancelPackActivity(): void {
  cancelPackCompletion();
  cancelAutoReveal();
  cancelStackTransition();
  cancelOpening();
}

async function revealAll(): Promise<void> {
  if (busy()) return;
  const pack = store.save.pack!;
  if (!$maybe('.stack-screen')) {
    revealPositions(pack.map((p, i) => (p.result ? -1 : i)).filter((i) => i >= 0));
    $maybe('.pack-actions .primary')?.focus({ preventScroll: true });
    return;
  }
  const run: AutoReveal = { cancelled: false, done: Promise.resolve() };
  autoRevealing = run;
  updateStackControls();
  syncStackLayers();
  run.done = (async () => {
    try {
      while (stackIndex < PACK_SIZE && !run.cancelled) {
        if (!store.save.pack![stackIndex].result) revealPositions([stackIndex]);
        await new Promise((r) => setTimeout(r, reducedMotion() ? 0 : 1100));
        if (run.cancelled) return;
        await moveStack(stackIndex + 1);
      }
    } finally {
      if (autoRevealing === run) {
        autoRevealing = null;
        if (location.hash === '#pack' && stackIndex < PACK_SIZE) {
          syncStackLayers();
          updateStackControls();
        }
      }
    }
  })();
  return run.done;
}

// ---- Screens ----

function bindPackDeck(): void {
  const deck = $('.pack-cards');
  deck.onclick = (e) => {
    if (Date.now() < swipedUntil || busy()) return;
    const target = e.target as Element;
    const button = target.closest<HTMLElement>('[data-reveal]');
    if (button) reveal(Number(button.dataset.reveal));
    else if (target.closest('[data-advance]')) advanceStack();
  };
  if (!$maybe('.stack-screen')) return;

  const canStep = () => !busy() && stackIndex < PACK_SIZE;
  const step = () => {
    if (store.save.pack![stackIndex].result) advanceStack();
    else reveal(stackIndex);
  };
  let touch: { x: number; y: number } | null = null;
  deck.onpointerdown = (e) => {
    if (e.button === 0) touch = { x: e.clientX, y: e.clientY };
  };
  deck.onpointercancel = () => {
    touch = null;
  };
  deck.onpointerup = (e) => {
    if (!touch) return;
    const dx = e.clientX - touch.x;
    const dy = e.clientY - touch.y;
    touch = null;
    if (dx > 48 && dx > Math.abs(dy) * 1.5 && canStep()) {
      swipedUntil = Date.now() + 350;
      step();
    }
  };
  deck.onkeydown = (e) => {
    if (e.key !== 'ArrowRight') return;
    e.preventDefault();
    if (canStep()) step();
  };
}

function resumeNoticeHTML(revealed: number): string {
  if (!resumeNotice) return '';
  const kept = revealed ? `The ${revealed} you already revealed ${revealed === 1 ? 'is' : 'are'} in your collection.` : 'Nothing is lost.';
  return `<p class="resume-notice" role="status">Your last pack was interrupted. A pack must be finished once opened, so it was saved for you. ${kept}</p>`;
}

export function packScreen(): void {
  cancelStackTransition();
  const pack = store.save.pack!;
  const revealed = pack.filter((p) => p.result).length;
  const stack = compactPack.matches;
  stackIndex = Math.min(LAST, Math.max(0, stackIndex));
  const deckLabel = stack ? 'aria-label="Tap the top card to reveal it, then tap again to continue" tabindex="0"' : '';
  $('#main').innerHTML = `<section aria-label="Open your pack" class="pack-screen ${stack ? 'stack-screen' : ''} ${opening ? 'is-opening' : ''}" ${opening ? 'aria-busy="true"' : ''}>`
    + `<div class="pack-heading"><span class="pack-session-label">YOUR PACK</span><span class="edition-label">${packSetName().toUpperCase()}</span><span class="pack-counter">${revealed} / ${PACK_SIZE} revealed</span></div>`
    + resumeNoticeHTML(revealed)
    + `<div class="pull-announcement visually-hidden" role="status" aria-live="polite" aria-atomic="true"></div>`
    + `<div class="pack-stage ${stack ? 'stack-stage' : ''}">${opening ? openingHTML() : ''}`
    + `<div class="pack-cards ${stack ? 'card-stack' : ''}" ${deckLabel}>${pack.map((p, i) => packItem(p, i, false, stack)).join('')}</div></div>`
    + (stack ? stackControlsHTML() : `<div class="pack-actions">${packActionsHTML(revealed)}</div>`)
    + `</section>`;
  syncStackLayers();
  bindPackDeck();
  bindStackControls();
  bindPackActions();
  if (opening && !opening.torn) bindTear();
  // A finished pack has no controls of its own, so a re-render must queue the recap again.
  if (!opening) schedulePackSummary([]);
}

/** Remember where the pack screen's cards and labels are, before the router changes the page layout. */
let packLayout: { cards?: number; label?: number; title?: DOMRect } = {};
export function snapshotPackLayout(): void {
  packLayout = {
    cards: $maybe('.pack-cards')?.getBoundingClientRect().top,
    label: $maybe('.pack-heading .edition-label')?.getBoundingClientRect().top,
    title: $maybe('.pack-session-label')?.getBoundingClientRect(),
  };
}

export function summaryScreen(): void {
  const pack = store.save.pack!;
  const newCount = pack.filter((p) => p.result?.isNew).length;
  const discoveries = newCount ? ` · ${newCount} new ${newCount === 1 ? 'discovery' : 'discoveries'}` : '';
  const earned = pack.reduce((sum, p) => sum + (p.result && !p.result.isNew ? DUPLICATE_VALUE[getCard(p.id).rarity] : 0), 0);
  const earnedHTML = earned ? ` · <span class="summary-earned">+${earned} ${CURRENCY}</span>` : '';
  // Offer the next pack right here: the free one if it is ready, else a standard one from the same set if affordable.
  const free = freePackReady(store.save);
  const next = standardPack(packSetId());
  const canOpen = free || store.save.wallet >= next.price;
  const anotherHTML = free
    ? '<button class="primary" id="another">Open free pack</button>'
    : canOpen
      ? `<button class="primary buy" id="another" aria-label="Open another pack, ${next.price} ${CURRENCY}">Open another<span class="price">${next.price}</span></button>`
      : '<button class="primary" id="another">Back to packs</button>';
  const { cards: from, label: labelFrom, title: titleFrom } = packLayout;
  packLayout = {};
  $('#main').innerHTML = `<section class="pack-summary">`
    + `<div class="summary-heading"><span class="edition-label">${packSetName().toUpperCase()}</span><h1 tabindex="-1">Your pack</h1><p class="intro">${PACK_SIZE_WORD} legends added to your collection${discoveries}${earnedHTML}.</p></div>`
    + `<div class="summary-cards">${pack.map((p, i) => packItem(p, i)).join('')}</div>`
    + setsCompletedByPack(pack, store.save.owned).map((s) => `<div class="story-banner set-complete-banner" role="status"><span class="edition-label">SET COMPLETE</span><strong>${s.name}</strong><span>All ${s.cards} cards discovered</span></div>`).join('')
    + unlockedByPack(pack, store.save.owned).map((s) => `<div class="story-banner" role="status"><span class="edition-label">STORY UNLOCKED</span><strong>${s.title}</strong><a class="secondary" href="#stories">Open Stories</a></div>`).join('')
    + `<div class="pack-actions">${anotherHTML}<div class="summary-links">${canOpen ? '<a class="collection-link" href="#packs">Back to packs</a>' : ''}<a class="collection-link" href="#collection">View collection</a></div></div>`
    + `</section>`;
  $('#another').onclick = () => {
    if (canOpen) return void startPack(free ? { free: true } : { def: next });
    location.hash = 'packs';
  };
  $('.summary-heading h1').focus({ preventScroll: true });
  // wide layout: the heading arrives above the cards, so glide the label and cards down instead of jumping
  const delta = from === undefined ? 0 : from - $('.summary-cards').getBoundingClientRect().top;
  if (delta && !reducedMotion()) {
    const glide = { duration: 1100, easing: 'cubic-bezier(.45,0,.2,1)' };
    $('.summary-cards').animate([{ transform: `translateY(${delta}px)` }, { transform: 'none' }], glide);
    const label = $('.summary-heading .edition-label');
    if (labelFrom !== undefined) label.animate([{ transform: `translateY(${labelFrom - label.getBoundingClientRect().top}px)` }, { transform: 'none' }], glide);
    const title = $('.summary-heading h1');
    if (titleFrom) {
      // "YOUR PACK" grows into the title instead of disappearing
      const to = title.getBoundingClientRect();
      const box = { transformOrigin: 'left top' };
      title.animate([{ ...box, opacity: 0.4, transform: `translate(${titleFrom.left - to.left}px, ${titleFrom.top - to.top}px) scale(${titleFrom.height / to.height})` }, { ...box, opacity: 1, transform: 'none' }], glide);
    }
    $$('.summary-heading .intro').forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 400, fill: 'backwards' }));
  }
}

// ---- Card items ----

const SPARKLES: [x: number, y: number, dx: number, dy: number][] = [
  [12, 14, -6, -15], [34, 9, 8, -12], [69, 12, 5, -18], [88, 23, 9, -10], [15, 35, -8, -9], [76, 38, 8, -12], [33, 46, -7, -16],
  [58, 28, 6, -10], [91, 54, 5, -14], [10, 65, -5, -12], [72, 67, 9, -16], [29, 77, -7, -9], [51, 87, 5, -12], [86, 88, 8, -14],
];

function sparkleHTML(): string {
  const sparks = SPARKLES.map(([x, y, dx, dy], i) =>
    `<i style="--x:${x}%;--y:${y}%;--drift-x:${dx}px;--drift-y:${dy}px;--spark-delay:${200 + i * 65}ms;--spark-size:${i % 3 === 0 ? 18 : 11}px"></i>`).join('');
  return `<div class="legendary-sparkles" aria-hidden="true">${sparks}</div>`;
}

function pullInfoHTML(p: PackSlot): string {
  const r = p.result;
  if (!r) return '';
  const next = nextTreatment(r.after, getCard(p.id).rarity);
  const rarity = getCard(p.id).rarity;
  const tag = `<span class="rarity-tag rarity-tag-${rarity.toLowerCase()}">${rarity.toUpperCase()}</span>`;
  const badge = r.treatmentUnlocked
    ? `<span class="treatment-unlocked">✦ ${r.treatmentUnlocked.toUpperCase()} TREATMENT UNLOCKED</span>`
    : `<span class="duplicate-label">+1 COPY · ${r.after} OWNED</span>`;
  const payout = r.isNew ? '' : `<span class="payout">+${DUPLICATE_VALUE[rarity]} ${CURRENCY.toUpperCase()}</span>`;
  return `<div class="pull-info"><div class="pull-badges">${tag}${badge}${payout}</div>`
    + `<p>${next ? `${r.after} / ${next.copies} copies toward ${next.name}` : 'Divine treatment · Highest treatment'}</p></div>`;
}

function packItem(p: PackSlot, i: number, fresh = false, stack = false): string {
  const c = getCard(p.id);
  const r = p.result;
  const legendary = !!r && c.rarity === 'Legendary';
  const visual = cardHTML(c, r?.after || 0, { back: !r, showTreatment: !!r?.treatmentUnlocked });
  const tag = stack ? 'button' : 'div';
  const face = r
    ? `<${tag} class="card-display ${stack ? 'stack-face' : ''}" ${stack ? `data-advance="${i}"` : 'role="group"'} aria-label="${stack ? 'Continue after ' : ''}${cardLabel(c)}${legendary ? ', Legendary rarity' : ''}${r.isNew ? ', New discovery' : ''}">`
      + visual
      + (fresh ? `<div class="reveal-back" aria-hidden="true">${cardHTML(c, 0, { back: true })}</div>` : '')
      + (fresh && legendary ? sparkleHTML() : '')
      + (r?.isNew ? '<span class="new-above"><span aria-hidden="true">✦</span> NEW</span>' : '')
      + `</${tag}>`
    : `<button class="card-button" ${opening ? 'disabled' : ''} data-mystery="${c.rarity.toLowerCase()}" data-reveal="${i}" aria-label="Reveal card ${i + 1}">${visual}</button>`;
  const info = stack ? '' : pullInfoHTML(p) || '<div class="pull-info"></div>';
  return `<div class="pack-item ${r ? 'revealed' : ''} ${fresh ? 'fresh' : ''} ${legendary ? 'legendary-pull' : ''} ${r?.isNew ? 'new-pull' : ''}" data-pack-position="${i}" ${stack && i < stackIndex ? 'hidden' : ''} style="--delay:${i * 75}ms;--origin-x:calc(${LAST / 2 - i} * (100% + 18px))">${face}${info}</div>`;
}

/** Remove the one-off reveal effects from a card. */
function settlePull(item: Element | null): void {
  item?.classList.remove('fresh');
  item?.querySelector('.legendary-sparkles')?.remove();
  item?.querySelector('.reveal-back')?.remove();
}

function refreshPack(fresh: number[]): void {
  if (!$maybe('.pack-screen')) return;
  const pack = store.save.pack!;
  const stack = !!$maybe('.stack-screen');
  // Hidden, not removed, so the cards do not jump mid-flip.
  $maybe('.resume-notice')?.style.setProperty('visibility', 'hidden');
  for (const i of fresh) {
    const old = $maybe(`[data-pack-position="${i}"]`);
    if (!old) continue;
    old.outerHTML = packItem(pack[i], i, true, stack);
    const item = $maybe(`[data-pack-position="${i}"]`);
    setTimeout(() => settlePull(item), 2400);
  }
  const revealed = pack.filter((p) => p.result).length;
  $('.pack-counter').textContent = `${revealed} / ${PACK_SIZE} revealed`;
  if (stack) {
    syncStackLayers();
    updateStackControls();
  } else if (revealed === PACK_SIZE) {
    $('.pack-actions').innerHTML = packActionsHTML(revealed);
    bindPackActions();
  }
  schedulePackSummary(fresh);
}

// ---- Revealing ----

function announcePull(text: string): void {
  const status = $maybe('.pull-announcement');
  if (status) status.textContent = text;
}

function revealAnnouncement(fresh: number[]): string {
  const pack = store.save.pack!;
  const newCount = fresh.filter((i) => pack[i].result?.isNew).length;
  const legendaryCount = fresh.filter((i) => getCard(pack[i].id).rarity === 'Legendary').length;
  if (fresh.length === 1) {
    const p = pack[fresh[0]];
    const r = p.result!;
    const outcome = r.isNew ? ' · New discovery!' : r.treatmentUnlocked ? ` · ${r.treatmentUnlocked} treatment unlocked!` : ' added to your collection.';
    return `${cardLabel(getCard(p.id))}${legendaryCount ? ' · Legendary' : ''}${outcome}`;
  }
  return `${fresh.length} cards revealed${newCount ? ` · ${newCount} new ${newCount === 1 ? 'discovery' : 'discoveries'}` : ''}${legendaryCount ? ` · ${legendaryCount} Legendary` : ''}.`;
}

/** Reveal pack positions and add those cards to the collection. Already-revealed positions are left as they are. */
export function revealPositions(positions: number[], announce = true): PackSlot[] {
  if (opening || stackTransition) throw new Error('Wait for the card animation to finish');
  const pack = store.save.pack;
  if (!pack || positions.some((i) => !Number.isInteger(i) || i < 0 || i > LAST)) throw new Error('Invalid reveal');
  const fresh = [...new Set(positions)].filter((i) => !pack[i].result);
  const wasFinished = pack.every((p) => p.result);
  // Judged before the reveal, so the pull that finishes the collection can still count as a discovery.
  const ownedEverything = ownsEverything(store.save.owned);
  for (const i of fresh) {
    const added = addCopy(store.save.owned, pack[i].id);
    store.save.owned = added.owned;
    pack[i].result = added.result;
    if (!added.result.isNew) payDuplicate(store.save, pack[i].id);
  }
  if (fresh.length) {
    resumeNotice = false;
    if (!wasFinished) recordPack(store.save);
    const questPaid = advanceQuest(store.save, fresh.map((i) => ({ card: getCard(pack[i].id), slot: pack[i] })), ownedEverything);
    persist();
    refreshPack(fresh);
    const milestonePaid = collectMilestones();
    if (questPaid) toast(`Daily quest complete · +${QUEST_REWARD} ${CURRENCY}${milestonePaid ? ` · milestones +${milestonePaid}` : ''}`);
    progress();
    if (announce) announcePull(revealAnnouncement(fresh));
  }
  return positions.map((i) => pack[i]);
}

function focusPackCard(): void {
  ($maybe('.card-stack .stack-top button') || $maybe('[data-reveal]'))?.focus({ preventScroll: true });
}

function reveal(i: number): void {
  revealPositions([i]);
  if ($maybe('.stack-screen')) focusPackCard();
  else ($maybe(`[data-reveal="${i + 1}"]`) || $maybe('.pack-actions .primary'))?.focus({ preventScroll: true });
}
