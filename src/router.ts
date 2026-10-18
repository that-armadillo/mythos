import { latestSetId, PACK_SIZE, setInfo, sets, splitName } from './cards';
import { collection } from './collection';
import { $, $$, $maybe, progress } from './dom';
import { storiesScreen, storyScreen } from './story-view';
import { cancelAutoReveal, cancelOpening, cancelPackCompletion, cancelStackTransition, opening, packScreen, snapshotPackLayout, startPack, summaryScreen, wrapperHTML } from './pack';
import { store } from './store';

const homeTemplate = $('#main').innerHTML;

const latest = setInfo(latestSetId);
$('footer span').innerHTML = `${latest.name.toUpperCase()} <i>·</i> ${latest.cards} CARDS`;

function home(): void {
  $('#main').innerHTML = homeTemplate;
  $('.home .edition-label span').textContent = `VOL. ${latest.volume}`;
  const [head, last] = splitName(latest.name);
  $('.home h1').innerHTML = `${head} <em>${last}</em>`;
  $('#home-pack-display').innerHTML = wrapperHTML(latestSetId);
  const open = $('#open-pack');
  open.onclick = () => startPack();
  progress();
}

function packsScreen(): void {
  const panels = sets.map((set) => `<article class="set-panel"><div class="set-art">${wrapperHTML(set.id)}</div><div class="set-info">`
    + `<span class="edition-label">${set.latest ? 'LATEST SET' : 'COLLECTION'}</span><h2>${set.name}</h2><p>${set.blurb}</p>`
    + `<div class="set-facts"><span>${set.cards} cards to discover</span><span>${PACK_SIZE} cards per pack</span></div>`
    + `<button class="primary set-open" data-set="${set.id}">Open pack</button></div></article>`).join('');
  $('#main').innerHTML = `<section class="sets-screen"><div class="sets-heading"><span class="edition-label">MYTHOS</span><h1>Packs</h1><p class="intro">Choose a set to open.</p></div><div class="set-grid">${panels}</div></section>`;
  $$('[data-set]').forEach((b) => (b.onclick = () => startPack({ setId: b.dataset.set })));
  progress();
}

/** Render the screen for the current URL hash. An unfinished pack always takes over. */
export function navigate(): void {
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
