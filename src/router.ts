import { cardLabel, getCard, latestSetId, ownsEverything, setComplete, setInfo, splitName } from './cards';
import { questById, questState } from './quests';
import { cardHTML } from './card-view';
import { collection, showCardInCollection } from './collection';
import { $, $$, $maybe, progress } from './dom';
import { storiesScreen, storyScreen } from './story-view';
import { cancelAutoReveal, cancelOpening, cancelPackCompletion, cancelStackTransition, opening, packScreen, snapshotPackLayout, startPack, summaryScreen, wrapperHTML } from './pack';
import { formatWait, freePackReady, freePackReadyAt } from './economy';
import { packsScreen } from './shop';
import { store } from './store';

const homeTemplate = $('#main').innerHTML;

const latest = setInfo(latestSetId);
$('footer span').innerHTML = `${latest.name.toUpperCase()} <i>·</i> ${latest.cards} CARDS`;

let homeTick: ReturnType<typeof setInterval> | undefined;

const freePackHint = () => `Next free pack in ${formatWait(freePackReadyAt(store.save) - Date.now())}`;

/** Keep the free-pack countdown current; redraw Home once the pack is ready. */
function tickHome(): void {
  const hint = $maybe('.home-hint');
  if (!hint) return clearInterval(homeTick);
  if (freePackReady(store.save)) home();
  else hint.textContent = freePackHint();
}

function home(): void {
  clearInterval(homeTick);
  $('#main').innerHTML = homeTemplate;
  $('.home .edition-label span').textContent = `VOL. ${latest.volume}`;
  const [head, last] = splitName(latest.name);
  $('.home h1').innerHTML = `${head} <em>${last}</em>`;
  $('#home-pack-display').innerHTML = wrapperHTML(latestSetId, setComplete(latestSetId, store.save.owned));
  const open = $('#open-pack');
  if (freePackReady(store.save)) {
    open.textContent = 'Open free pack';
    open.onclick = () => startPack({ free: true });
  } else {
    open.textContent = 'Visit packs';
    open.onclick = () => {
      location.hash = 'packs';
    };
    $('.home-actions').insertAdjacentHTML('afterend', `<p class="home-hint">${freePackHint()}</p>`);
    homeTick = setInterval(tickHome, 15_000);
  }
  const quest = questState(store.save, ownsEverything(store.save.owned));
  const today = questById(quest.id);
  ($maybe('.home-hint') ?? $('.home-actions')).insertAdjacentHTML('afterend', `<p class="home-quest">Daily quest: <strong>${today.label}</strong> · <span class="quest-count">${quest.claimed ? 'done ✓' : `${quest.progress} / ${today.goal}`}</span></p>`);
  const pinned = store.save.showcase;
  if (pinned.length) {
    $('.home').insertAdjacentHTML('beforeend', `<section class="pinned" aria-label="Your showcase"><span class="edition-label">YOUR SHOWCASE</span><div class="pinned-cards">`
      + pinned.map((id) => `<button class="card-button pinned-card" data-pinned="${id}" aria-label="${cardLabel(getCard(id))}, open in collection">${cardHTML(getCard(id), store.save.owned[id])}</button>`).join('')
      + `</div></section>`);
    $$('[data-pinned]').forEach((b) => (b.onclick = () => showCardInCollection(b.dataset.pinned!)));
  }
  progress();
}

/** Render the screen for the current URL hash. An unfinished pack always takes over. */
export function navigate(): void {
  $$<HTMLDialogElement>('dialog[open]').forEach((d) => d.close());
  snapshotPackLayout();
  cancelPackCompletion();
  let view = location.hash.slice(1) || 'home';
  const pack = store.save.pack;
  if (pack?.some((p) => !p.result) && view !== 'pack') {
    view = 'pack';
    history.replaceState(null, '', '#pack');
  }
  if (view === 'pack' && pack?.every((p) => p.result) && !$maybe('.pack-screen')) {
    view = 'pack-summary';
    history.replaceState(null, '', '#pack-summary');
  }
  if (view !== 'pack') cancelAutoReveal();
  cancelStackTransition();
  if (opening && view !== 'pack') cancelOpening();

  const focused = (view === 'pack' || view === 'pack-summary') && !!pack;
  document.body.classList.toggle('pack-focus', focused);
  document.body.classList.toggle('summary-view', focused && view === 'pack-summary');
  $('.site-header').inert = focused && view === 'pack';
  $('footer').inert = focused;

  const active = view === 'collection' ? 'collection' : view === 'stories' || view.startsWith('story/') ? 'stories' : ['packs', 'pack', 'pack-summary'].includes(view) ? 'packs' : 'home';
  $$('nav a').forEach((a) => {
    const isActive = a.getAttribute('href') === `#${active}`;
    a.classList.toggle('active', isActive);
    if (isActive) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  if (view === 'collection') collection();
  else if (view === 'packs') packsScreen();
  else if (view.startsWith('story/') && storyScreen(view.slice(6))) { /* rendered */ }
  else if (view === 'stories' || view.startsWith('story/')) {
    if (view !== 'stories') history.replaceState(null, '', '#stories');
    storiesScreen();
  }
  else if (view === 'pack-summary' && pack) summaryScreen();
  else if (view === 'pack' && pack) {
    if (!opening || !$maybe('.is-opening')) packScreen();
  } else if (view === 'pack') packsScreen();
  else home();
  progress();
  window.scrollTo(0, 0);
}
