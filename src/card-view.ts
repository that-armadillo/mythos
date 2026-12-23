import { setInfo, setSize, sharesName, treatment } from './cards';
import { cardSymbol } from './symbols';
import type { Card, Rarity } from './types';

const rarityMarks: Record<Rarity, string> = { Common: '◇', Uncommon: '◈', Rare: '✦', Epic: '✦ ✦', Legendary: '✶' };

const cornerMark = (side: 'left' | 'right') =>
  `<svg class="corner-mark corner-${side}" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m8 2 6 6-6 6-6-6z" stroke="currentColor" stroke-width="1.3"/></svg>`;

function cardBack(c: Card): string {
  const set = setInfo(c.setId);
  return `<div class="card card-back set-${c.setId}" style="--ink:${set.backInk}"><div class="back-inner"><div class="back-art"><span class="back-wordmark">MYTHOS</span></div><div class="back-set">${set.name.toUpperCase()}</div><div class="back-edition">VOL. ${set.volume}</div></div></div>`;
}

/** Words of nine letters or more would touch the frame, so those names are set a little smaller. So are names that would wrap to three lines. */
const titleHTML = (name: string) => (/\S{9,}/.test(name) || name.length > 18 ? `<span class="long-name">${name}</span>` : name);

interface CardOptions {
  hidden?: boolean;
  back?: boolean;
  showTreatment?: boolean;
}

export function cardHTML(c: Card, count = 0, { hidden = false, back = false, showTreatment = true }: CardOptions = {}): string {
  if (back) return cardBack(c);
  const cosmetic = !hidden && showTreatment ? treatment(count, c.rarity) : 'Standard';
  return `<div class="card category-${c.category.toLowerCase()} rarity-${c.rarity.toLowerCase()} treatment-${cosmetic.toLowerCase()} ${hidden ? 'unowned' : ''}${sharesName(c) ? ' shares-name' : ''}">`
    + `<div class="treatment-engraving" aria-hidden="true"></div>`
    + `<div class="card-inner"><div class="card-frame" aria-hidden="true"></div>${cornerMark('left')}${cornerMark('right')}`
    + `<div class="card-top"><span>${c.category.toUpperCase()}</span><span>${String(c.number).padStart(2, '0')} / ${setSize(c.setId)}</span></div>`
    + `<div class="card-art">${cardSymbol(c)}</div>`
    + `<div class="card-title">${titleHTML(c.name)}</div>`
    + `<div class="card-subtitle">${c.subtitle}</div>`
    + `<div class="card-bottom" aria-label="${c.rarity} rarity"><span class="rarity-emblem" aria-hidden="true">${rarityMarks[c.rarity]}</span></div>`
    + `</div>${hidden ? '<span class="unowned-tag">UNDISCOVERED</span>' : ''}${cosmetic === 'Divine' ? '<div class="divine-sheen" aria-hidden="true"><i></i></div>' : ''}</div>`;
}
