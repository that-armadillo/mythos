import { cardLabel, getCard, ownsEverything, PACK_SIZE, setComplete, sets } from './cards';
import { QUEST_REWARD, questById, questState } from './quests';
import { $, $$, $maybe, progress } from './dom';
import { activeSpecial, CURRENCY, formatWait, FREE_PACK_HOURS, freePackReadyAt, milestoneProgress, nextSpecialAt, premiumPack, standardPack, type PackDef } from './economy';
import { startPack, wrapperHTML } from './pack';
import { store } from './store';

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

let tick: ReturnType<typeof setInterval> | undefined;

function priceButton(def: PackDef, label: string, extra = ''): string {
  const short = def.price > store.save.wallet;
  return `<button class="${extra || 'primary'} buy${short ? ' short' : ''}" data-pack="${def.id}" data-set="${def.setId}" aria-label="${esc(label)}, ${def.price} ${CURRENCY}${short ? `, you need ${def.price - store.save.wallet} more` : ''}">${esc(label)}<span class="price">${def.price}</span></button>`;
}

function freeOfferHTML(now: number): string {
  const readyAt = freePackReadyAt(store.save);
  const ready = now >= readyAt;
  return `<article class="offer free-offer"><span class="edition-label">FREE PACK</span><h2>A gift every ${FREE_PACK_HOURS} hours</h2>`
    + `<p>One standard pack, on the house.</p>`
    + (ready
      ? `<button class="primary" id="take-free">Open free pack</button>`
      : `<p class="offer-wait">Ready in <strong data-until="${readyAt}">${formatWait(readyAt - now)}</strong></p>`)
    + `</article>`;
}

function specialOfferHTML(now: number): string {
  const offer = activeSpecial(now);
  if (!offer) {
    const at = nextSpecialAt(now);
    return `<article class="offer special-offer idle"><span class="edition-label">LIMITED PACK</span><h2>No special pack right now</h2><p>A themed pack returns in <strong data-until="${at}">${formatWait(at - now)}</strong>. Each one comes around again.</p></article>`;
  }
  return `<article class="offer special-offer"><span class="edition-label">LIMITED PACK · ENDS IN <strong data-until="${offer.endsAt}">${formatWait(offer.endsAt - now)}</strong></span>`
    + `<h2>${esc(offer.def.name)}</h2><p>${esc(offer.def.blurb)}</p>${priceButton(offer.def, 'Buy pack')}</article>`;
}

function questOfferHTML(now: number): string {
  const state = questState(store.save, ownsEverything(store.save.owned), now);
  const quest = questById(state.id);
  const pct = Math.min(100, (state.progress / quest.goal) * 100);
  return `<article class="offer quest-offer${state.claimed ? ' is-done' : ''}"><span class="edition-label">DAILY QUEST · +${QUEST_REWARD} ${CURRENCY.toUpperCase()}</span>`
    + `<h2>${esc(quest.label)}</h2>`
    + (state.claimed
      ? `<p>Done for today. A new quest arrives at midnight.</p>`
      : `<div class="quest-progress"><div class="progress-track" role="progressbar" aria-label="Quest progress" aria-valuemin="0" aria-valuemax="${quest.goal}" aria-valuenow="${state.progress}"><div style="width:${pct}%"></div></div><span class="quest-count">${state.progress} / ${quest.goal}</span></div>`)
    + `</article>`;
}

function milestonesHTML(): string {
  const list = milestoneProgress(store.save);
  const paid = list.filter((m) => m.claimed).length;
  const rows = list.map((m) => `<li${m.claimed ? ' class="is-done"' : ''}><span class="milestone-label">${esc(m.label)}</span><span class="milestone-reward">+${m.reward}<span class="sr-only"> ${CURRENCY}</span></span>`
    + (m.claimed
      ? `<span class="milestone-state">Reward collected</span>`
      : `<div class="progress-track" aria-hidden="true"><div style="width:${(m.count / m.goal) * 100}%"></div></div><span class="milestone-count">${m.count} / ${m.goal}</span>`)
    + `</li>`).join('');
  return `<section class="milestones" aria-labelledby="milestones-title"><div class="milestones-heading"><h2 id="milestones-title">Milestones</h2><span>${paid} of ${list.length} reached</span></div><ul>${rows}</ul></section>`;
}

function historyHTML(): string {
  const list = store.save.history;
  if (!list.length) return '';
  const date = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const rows = list.map((h) => `<li><div class="history-meta"><strong>${esc(h.name)}</strong><time datetime="${new Date(h.at).toISOString()}">${date.format(h.at)}</time></div>`
    + `<div class="history-cards">${h.cards.map((c) => {
      const card = getCard(c.id);
      return `<span class="history-card odds-${card.rarity.toLowerCase()}">${c.isNew ? '<span class="history-new" aria-hidden="true">✦</span>' : ''}${esc(cardLabel(card))}${c.isNew ? '<span class="sr-only"> (new)</span>' : ''}</span>`;
    }).join('')}</div></li>`).join('');
  return `<section class="pack-history" aria-labelledby="history-title"><h2 id="history-title">Recent packs</h2><ol>${rows}</ol></section>`;
}

/** Order a pack: look up the definition from the button's data. */
function defFor(id: string, setId: string): PackDef | undefined {
  if (id === 'standard') return standardPack(setId);
  if (id === 'premium') return premiumPack(setId);
  const special = activeSpecial();
  return special?.def.id === id ? special.def : undefined;
}

export function packsScreen(): void {
  const now = Date.now();
  const panels = sets.map((set) => `<article class="set-panel"><div class="set-art">${wrapperHTML(set.id, setComplete(set.id, store.save.owned))}</div><div class="set-info">`
    + `<span class="edition-label">${set.latest ? 'LATEST SET' : 'COLLECTION'}</span><h2>${set.name}</h2><p>${set.blurb}</p>`
    + `<div class="set-facts"><span>${set.cards} cards to discover</span><span>${PACK_SIZE} cards per pack</span><span>Premium guarantees an Epic or better</span></div>`
    + `<div class="buy-row">${priceButton(standardPack(set.id), 'Standard pack')}${priceButton(premiumPack(set.id), 'Premium pack', 'secondary')}</div></div></article>`).join('');
  $('#main').innerHTML = `<section class="sets-screen shop"><div class="sets-heading"><span class="edition-label">MYTHOS</span><h1>Packs</h1>`
    + `<p class="intro">You have <strong class="wallet-inline">${store.save.wallet} ${CURRENCY}</strong>. Duplicates and milestones earn more, and cards you are missing can be bought in your <a href="#collection">collection</a>.</p></div>`
    + `<div class="offer-row">${freeOfferHTML(now)}${specialOfferHTML(now)}</div>${questOfferHTML(now)}<div class="set-grid">${panels}</div>${milestonesHTML()}${historyHTML()}</section>`;
  $maybe('#take-free')?.addEventListener('click', () => startPack({ free: true }));
  $$('.buy').forEach((b) => (b.onclick = () => {
    const def = defFor(b.dataset.pack!, b.dataset.set!);
    if (def) void startPack({ def, setId: def.setId });
    else packsScreen();
  }));
  progress();

  clearInterval(tick);
  tick = setInterval(() => {
    const timers = $$('[data-until]');
    if (location.hash !== '#packs' || !timers.length) return clearInterval(tick);
    const t = Date.now();
    let expired = false;
    timers.forEach((el) => {
      const left = Number(el.dataset.until) - t;
      if (left <= 0) expired = true;
      else el.textContent = formatWait(left);
    });
    if (expired) packsScreen();
  }, 15_000);
}
