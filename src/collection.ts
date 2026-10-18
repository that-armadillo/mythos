import { cards, getCard, nextTreatment, sets, setName, setSize, treatment, treatments } from './cards';
import { cardHTML } from './card-view';
import { showDialog } from './dialogs';
import { storiesForCard } from './stories';
import { $, $$, progress } from './dom';
import { store } from './store';
import type { Card } from './types';

const FILTERS = ['All', 'Gods', 'Heroes', 'Creatures', 'Relics & Places'] as const;
type Filter = (typeof FILTERS)[number];

let filter: Filter = 'All';
let ownedOnly = false;
let collectionSet = sets[0].id;
let pendingDetail: string | null = null;

/** Go to the collection and open this card's detail. */
export function showCardInCollection(id: string): void {
  pendingDetail = id;
  filter = 'All';
  ownedOnly = false;
  location.hash = 'collection';
}

export function resetCollectionView(): void {
  filter = 'All';
  ownedOnly = false;
}

function matchesFilter(c: Card): boolean {
  if (filter === 'All') return true;
  if (filter === 'Relics & Places') return c.category === 'Relics' || c.category === 'Places';
  return c.category === filter;
}

function collectionItemHTML(c: Card): string {
  const count = store.save.owned[c.id] || 0;
  const label = `${c.name}, ${count} copies, ${c.rarity}, ${count ? treatment(count) : 'undiscovered'} treatment`;
  return `<button class="collection-item card-button ${!count ? 'is-undiscovered' : ''}" data-detail="${c.id}" aria-label="${label}">`
    + cardHTML(c, count, { hidden: !count })
    + `<div class="collection-card-meta"><span>${c.name}</span><span>${count ? `×${count}` : '—'}</span></div></button>`;
}

export function collection(): void {
  const owned = store.save.owned;
  const setCards = cards.filter((c) => c.setId === collectionSet);
  const discovered = setCards.filter((c) => owned[c.id]).length;
  const total = setCards.length;
  const copies = setCards.reduce((sum, c) => sum + (owned[c.id] || 0), 0);
  const visible = setCards.filter((c) => matchesFilter(c) && (!ownedOnly || owned[c.id]));
  const setOptions = sets.map((set) => `<option value="${set.id}" ${set.id === collectionSet ? 'selected' : ''}>${set.name}</option>`).join('');
  const filterButtons = FILTERS.map((f) => `<button aria-pressed="${f === filter}" data-filter="${f}" class="${f === filter ? 'selected' : ''}">${f}</button>`).join('');

  $('#main').innerHTML = `<section class="collection-screen">`
    + `<div class="collection-heading"><h1>Your Collection</h1><div class="set-select"><label for="collection-set">Set</label><select id="collection-set">${setOptions}</select></div></div>`
    + `<div class="collection-stats"><strong>${discovered} of ${total} discovered</strong><div class="progress-track"><div style="width:${total ? (discovered / total) * 100 : 0}%"></div></div><span>${copies} total copies</span></div>`
    + `<div class="filter-row"><div class="filters" role="group" aria-label="Card categories">${filterButtons}</div><label><input type="checkbox" id="owned-only" ${ownedOnly ? 'checked' : ''}> Owned only</label></div>`
    + `<div class="collection-grid">${visible.map(collectionItemHTML).join('')}</div>`
    + (visible.length ? '' : '<div class="empty"><h2>No discoveries here yet.</h2><p>Open a pack to begin filling your collection.</p></div>')
    + `</section>`;

  $<HTMLSelectElement>('#collection-set').onchange = (e) => {
    const value = (e.target as HTMLSelectElement).value;
    if (!sets.some((set) => set.id === value)) return;
    collectionSet = value;
    collection();
    $('#collection-set').focus({ preventScroll: true });
  };
  $$('[data-filter]').forEach((b) => (b.onclick = () => {
    filter = b.dataset.filter as Filter;
    collection();
    $(`[data-filter="${filter}"]`).focus({ preventScroll: true });
  }));
  $<HTMLInputElement>('#owned-only').onchange = (e) => {
    ownedOnly = (e.target as HTMLInputElement).checked;
    collection();
    $('#owned-only').focus({ preventScroll: true });
  };
  $$('[data-detail]').forEach((b) => (b.onclick = () => detail(b.dataset.detail!)));
  progress();
  if (pendingDetail) {
    const id = pendingDetail;
    pendingDetail = null;
    detail(id);
  }
}

function detail(id: string): void {
  if (location.hash !== '#collection') return;
  const c = getCard(id);
  const count = store.save.owned[id] || 0;
  const next = nextTreatment(count);
  const progressPercent = Math.min(100, (count / (next?.copies || treatments.at(-1)!.copies)) * 100);
  const steps = treatments.map((t) => `<span class="${count >= t.copies ? 'unlocked' : ''}">${t.name}<small>${t.copies} ${t.copies === 1 ? 'copy' : 'copies'}</small></span>`).join('');
  showDialog($<HTMLDialogElement>('#detail'), `<div class="detail-layout">`
    + `<div class="detail-card">${cardHTML(c, count, { hidden: !count })}</div>`
    + `<div class="detail-content">`
    + `<span class="edition-label">${setName(c.setId).toUpperCase()} · ${String(c.number).padStart(2, '0')} / ${setSize(c.setId)}</span>`
    + `<h2>${c.name}</h2>`
    + `<div class="detail-badges"><span>Rarity: ${c.rarity}</span><span>${c.category}</span><span>Greek</span>${storiesForCard(c.id).map((s) => `<span>Story: ${s.title}</span>`).join('')}</div>`
    + `<h3>${c.subtitle}</h3><p class="mythology">${c.description}</p>`
    + `<div class="associations"><span>SYMBOLS & ASSOCIATIONS</span><p>${c.associations}</p></div>`
    + `<div class="treatment-detail">`
    + `<div><span>Treatment</span><strong>${count ? treatment(count) : 'Undiscovered'}</strong></div>`
    + `<div><span>Copies owned</span><strong>${count}</strong></div>`
    + `<div class="progress-track"><div style="width:${progressPercent}%"></div></div>`
    + `<p>${next ? `Progress to ${next.name}: ${count} / ${next.copies}` : 'Divine treatment unlocked · Highest treatment'}</p>`
    + (next ? `<p class="next-treatment-description">${next.description}</p>` : '')
    + `<div class="treatment-steps">${steps}</div>`
    + `</div></div></div>`);
}
