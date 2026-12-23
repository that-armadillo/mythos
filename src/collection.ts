import { cardLabel, cards, getCard, latestSetId, nextTreatment, sets, setInfo, setName, setSize, treatment, treatmentsFor } from './cards';
import { cardHTML } from './card-view';
import { showDialog } from './dialogs';
import { buyCard, CARD_PRICE, CURRENCY } from './economy';
import { collectMilestones } from './rewards';
import { isUnlocked, storiesAwaiting, storiesForCard } from './stories';
import { $, $$, progress, toast } from './dom';
import { CATEGORY_FILTERS, selectCards, SORTS, STATUSES } from './collection-filter';
import type { CategoryFilter, Sort, Status } from './collection-filter';
import { persist, store } from './store';
import { SHOWCASE_SIZE, togglePin } from './showcase';
import type { Card } from './types';

const STATUS_LABELS: Record<Status, string> = { all: 'All cards', owned: 'Owned', missing: 'Missing' };
const SORT_LABELS: Record<Sort, string> = { number: 'Number', name: 'Name', rarity: 'Rarity', copies: 'Copies owned', treatment: 'Next treatment' };

let filter: CategoryFilter = 'All';
let status: Status = 'all';
let search = '';
let sort: Sort = 'number';
let collectionSet = latestSetId;
// Selects keep focus after a mouse pick, so the stylesheet only highlights them for keyboard users.
const setKeyboardUsed = (v: boolean): void => {
  document.body.classList.toggle('using-keyboard', v);
};
document.addEventListener('keydown', () => setKeyboardUsed(true), true);
document.addEventListener('pointerdown', () => setKeyboardUsed(false), true);

/** Card ids in the order the grid shows them, for stepping through card detail. */
let shownIds: string[] = [];

let pendingDetail: string | null = null;

/** Go to the collection and open this card's detail. */
export function showCardInCollection(id: string): void {
  pendingDetail = id;
  collectionSet = getCard(id).setId;
  filter = 'All';
  status = 'all';
  search = '';
  sort = 'number';
  location.hash = 'collection';
}

export function resetCollectionView(): void {
  filter = 'All';
  status = 'all';
  search = '';
  sort = 'number';
}

/** Copies owned; sorted by next treatment, progress toward it instead. */
function copiesText(count: number, rarity: Card['rarity']): string {
  if (!count) return '—';
  const next = sort === 'treatment' ? nextTreatment(count, rarity) : null;
  return next ? `${count} / ${next.copies}` : `×${count}`;
}

function collectionItemHTML(c: Card): string {
  const count = store.save.owned[c.id] || 0;
  const awaiting = storiesAwaiting(c.id, store.save.owned).map((s) => s.title);
  const needed = awaiting.length ? `, needed to unlock ${awaiting.join(' and ')}` : '';
  const label = `${cardLabel(c)}, ${count} copies, ${c.rarity}, ${count ? treatment(count, c.rarity) : 'undiscovered'} treatment${needed}`;
  return `<button class="collection-item card-button ${!count ? 'is-undiscovered' : ''}" data-detail="${c.id}" aria-label="${label}">`
    + (awaiting.length ? `<span class="story-pip" title="Needed for ${awaiting.join(', ')}" aria-hidden="true">✦ STORY</span>` : '')
    + cardHTML(c, count, { hidden: !count })
    + `<div class="collection-card-meta"><span>${cardLabel(c)}</span><span>${copiesText(count, c.rarity)}</span></div></button>`;
}

function emptyHTML(): string {
  if (search || filter !== 'All' || status !== 'all') return '<div class="empty"><h2>No cards match.</h2><p>Try a different search or filter.</p></div>';
  return '<div class="empty"><h2>No discoveries here yet.</h2><p>Open a pack to begin filling your collection.</p></div>';
}

/** Redraw only the cards, so the search box and filters keep their focus and text. */
function renderResults(): void {
  const setCards = cards.filter((c) => c.setId === collectionSet);
  const visible = selectCards(setCards, store.save.owned, { category: filter, status, query: search, sort });
  shownIds = visible.map((c) => c.id);
  $('#collection-results').innerHTML = `<div class="collection-grid">${visible.map(collectionItemHTML).join('')}</div>${visible.length ? '' : emptyHTML()}`;
}

export function collection(): void {
  const owned = store.save.owned;
  const setCards = cards.filter((c) => c.setId === collectionSet);
  const discovered = setCards.filter((c) => owned[c.id]).length;
  const total = setCards.length;
  const copies = setCards.reduce((sum, c) => sum + (owned[c.id] || 0), 0);
  const setOptions = sets.map((set) => `<option value="${set.id}" ${set.id === collectionSet ? 'selected' : ''}>${set.name}</option>`).join('');
  const filterButtons = CATEGORY_FILTERS.map((f) => `<button aria-pressed="${f === filter}" data-filter="${f}" class="${f === filter ? 'selected' : ''}">${f}</button>`).join('');

  $('#main').innerHTML = `<section class="collection-screen">`
    + `<div class="collection-heading"><h1>Your Collection</h1><div class="set-select"><label for="collection-set">Set</label><select id="collection-set">${setOptions}</select></div></div>`
    + `<div class="collection-stats"><strong>${discovered} of ${total} discovered${total && discovered === total ? ' <span class="complete-badge">✦ Complete</span>' : ''}</strong><div class="progress-track"><div style="width:${total ? (discovered / total) * 100 : 0}%"></div></div><span>${copies} total copies</span></div>`
    + `<div class="filter-row"><div class="filters" role="group" aria-label="Card categories">${filterButtons}</div></div>`
    + `<div class="filter-row collection-tools"><input type="search" id="collection-search" placeholder="Search cards" aria-label="Search cards by name">`
    + `<div class="tool-field"><span aria-hidden="true">Show</span><select id="collection-status" aria-label="Show">${STATUSES.map((v) => `<option value="${v}" ${v === status ? 'selected' : ''}>${STATUS_LABELS[v]}</option>`).join('')}</select></div>`
    + `<div class="tool-field"><span aria-hidden="true">Sort</span><select id="collection-sort" aria-label="Sort by">${SORTS.map((v) => `<option value="${v}" ${v === sort ? 'selected' : ''}>${SORT_LABELS[v]}</option>`).join('')}</select></div></div>`
    + `<div id="collection-results"></div>`
    + `</section>`;
  renderResults();

  $<HTMLSelectElement>('#collection-set').onchange = (e) => {
    const value = (e.target as HTMLSelectElement).value;
    if (!sets.some((set) => set.id === value)) return;
    collectionSet = value;
    collection();
    $('#collection-set').focus({ preventScroll: true });
  };
  $$('[data-filter]').forEach((b) => (b.onclick = () => {
    filter = b.dataset.filter as CategoryFilter;
    $$('[data-filter]').forEach((other) => {
      other.classList.toggle('selected', other === b);
      other.setAttribute('aria-pressed', String(other === b));
    });
    renderResults();
  }));
  $<HTMLSelectElement>('#collection-status').onchange = (e) => {
    status = (e.target as HTMLSelectElement).value as Status;
    renderResults();
  };
  $<HTMLSelectElement>('#collection-sort').onchange = (e) => {
    sort = (e.target as HTMLSelectElement).value as Sort;
    renderResults();
  };
  const searchBox = $<HTMLInputElement>('#collection-search');
  searchBox.value = search;
  searchBox.oninput = () => {
    search = searchBox.value;
    renderResults();
  };
  $('#collection-results').onclick = (e) => {
    const item = (e.target as Element).closest<HTMLElement>('[data-detail]');
    if (item) detail(item.dataset.detail!);
  };
  progress();
  if (pendingDetail) {
    const id = pendingDetail;
    pendingDetail = null;
    detail(id);
  }
}

/** Buy button for a card the player is missing. It asks once more before spending. */
function bindBuy(c: Card): void {
  const box = $('#buy-card');
  const price = CARD_PRICE[c.rarity];
  const ask = () => {
    box.innerHTML = `<button class="primary buy${store.save.wallet < price ? ' short' : ''}" id="buy-start" aria-label="Buy this card, ${price} ${CURRENCY}">Buy this card<span class="price">${price}</span></button>`;
    $('#buy-start').onclick = () => {
      const short = price - store.save.wallet;
      if (short > 0) return toast(`You need ${short} more ${CURRENCY} for ${cardLabel(c)}.`);
      box.innerHTML = `<p>Spend ${price} of your ${store.save.wallet} ${CURRENCY} on ${cardLabel(c)}?</p><div class="dialog-actions"><button class="secondary" id="buy-cancel">Not now</button><button class="primary" id="buy-confirm">Buy card</button></div>`;
      $('#buy-cancel').onclick = () => {
        ask();
        $('#buy-start').focus();
      };
      $('#buy-confirm').onclick = () => buy(c);
      $('#buy-cancel').focus();
      box.scrollIntoView({ block: 'nearest' });
    };
  };
  ask();
}

function buy(c: Card): void {
  const awaiting = storiesAwaiting(c.id, store.save.owned);
  if (!buyCard(store.save, c.id)) return toast('That card could not be bought.');
  persist();
  const unlocked = awaiting.filter((s) => isUnlocked(s, store.save.owned)).map((s) => s.title);
  if (!collectMilestones()) toast(`${cardLabel(c)} joins your collection.`);
  // Redraw behind the dialog, but keep stepping through the same cards even if a filter now hides this one.
  const order = shownIds;
  collection();
  shownIds = order;
  detail(c.id);
  if (unlocked.length) $('.detail-badges').insertAdjacentHTML('afterend', `<p class="buy-note" role="status">Story unlocked: <a href="#stories">${unlocked.join(', ')}</a></p>`);
  // On phones the button sits below the art, so go back up to show the revealed card.
  $('#detail').scrollTop = 0;
  $('#pin-toggle').focus({ preventScroll: true });
}

function detail(id: string): void {
  if (location.hash !== '#collection') return;
  const c = getCard(id);
  const count = store.save.owned[id] || 0;
  const next = nextTreatment(count, c.rarity);
  const ladder = treatmentsFor(c.rarity);
  const progressPercent = Math.min(100, (count / (next?.copies || ladder.at(-1)!.copies)) * 100);
  const steps = ladder.map((t) => `<span class="${count >= t.copies ? 'unlocked' : ''}">${t.name}<small>${t.copies} ${t.copies === 1 ? 'copy' : 'copies'}</small></span>`).join('');
  const dialog = $<HTMLDialogElement>('#detail');
  const at = shownIds.indexOf(id);
  const canStep = at >= 0 && shownIds.length > 1;
  const neighbour = (step: number) => shownIds[(at + step + shownIds.length) % shownIds.length];
  const stepButton = (step: number, name: string, arrow: string) => `<button class="icon-button" data-step="${step}" aria-label="${name} card: ${cardLabel(getCard(neighbour(step)))}">${arrow}</button>`;
  showDialog(dialog, (canStep ? `<div class="detail-nav">${stepButton(-1, 'Previous', '‹')}<span>${at + 1} / ${shownIds.length}</span>${stepButton(1, 'Next', '›')}</div>` : '')
    + `<div class="detail-layout">`
    + `<div class="detail-card">${cardHTML(c, count, { hidden: !count })}</div>`
    + `<div class="detail-content">`
    + `<span class="edition-label">${setName(c.setId).toUpperCase()} · ${String(c.number).padStart(2, '0')} / ${setSize(c.setId)}</span>`
    + `<h2>${c.name}</h2>`
    + `<div class="detail-badges"><span>Rarity: ${c.rarity}</span><span>${c.category}</span><span>${setInfo(c.setId).culture}</span>${storiesForCard(c.id).map((s) => `<span>Story: ${s.title}</span>`).join('')}</div>`
    + `<h3>${c.subtitle}</h3><p class="mythology">${c.description}</p>`
    + `<div class="associations"><span>SYMBOLS & ASSOCIATIONS</span><p>${c.associations}</p></div>`
    + `<div class="treatment-detail">`
    + `<div><span>Treatment</span><strong>${count ? treatment(count, c.rarity) : 'Undiscovered'}</strong></div>`
    + `<div><span>Copies owned</span><strong>${count}</strong></div>`
    + `<div class="progress-track"><div style="width:${progressPercent}%"></div></div>`
    + `<p>${next ? `Progress to ${next.name}: ${count} / ${next.copies}` : 'Divine treatment unlocked · Highest treatment'}</p>`
    + (next ? `<p class="next-treatment-description">${next.description}</p>` : '')
    + `<div class="treatment-steps">${steps}</div>`
    + `</div>`
    + (count ? `<button class="secondary pin-toggle" id="pin-toggle"></button>` : `<div class="buy-card" id="buy-card"></div>`)
    + `</div></div>`);
  const step = (by: number) => {
    detail(neighbour(by));
    dialog.scrollTop = 0;
    dialog.querySelector<HTMLElement>(`[data-step="${by}"]`)?.focus({ preventScroll: true });
  };
  $$('[data-step]').forEach((b) => (b.onclick = () => step(Number(b.dataset.step))));
  dialog.onkeydown = (e) => {
    if (!canStep || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    step(e.key === 'ArrowLeft' ? -1 : 1);
  };
  // Swipe sideways on touch; mostly vertical moves stay a scroll.
  let touch: { x: number; y: number } | null = null;
  dialog.ontouchstart = (e) => {
    touch = canStep && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  };
  dialog.ontouchend = (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x;
    const dy = e.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) step(dx > 0 ? -1 : 1);
  };
  if (!count) bindBuy(c);
  const pin = document.querySelector<HTMLButtonElement>('#pin-toggle');
  if (!pin) return;
  const sync = () => {
    const on = store.save.showcase.includes(id);
    pin.setAttribute('aria-pressed', String(on));
    pin.textContent = on ? '✦ In your showcase · Unpin' : `Pin to showcase (${store.save.showcase.length} / ${SHOWCASE_SIZE})`;
  };
  sync();
  pin.onclick = () => {
    const outcome = togglePin(store.save, id);
    if (outcome === 'full') return toast(`Your showcase holds ${SHOWCASE_SIZE} cards. Unpin one first.`);
    persist();
    sync();
  };
}
