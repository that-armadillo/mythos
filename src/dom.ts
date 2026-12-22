import { cards } from './cards';
import { store } from './store';

/** Query an element that must exist. */
export function $<T extends HTMLElement = HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
}

/** Query an element that may be absent. */
export const $maybe = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector);

export const $$ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelectorAll<T>(selector);

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export function toast(text: string): void {
  clearTimeout(toastTimer);
  const el = $('#toast');
  el.textContent = text;
  // A popover sits in the top layer, so it shows above an open dialog; reopening moves it to the front.
  el.hidePopover();
  el.showPopover();
  toastTimer = setTimeout(() => el.hidePopover(), 3500);
}

export function progress(): void {
  $('#nav-count').textContent = `${Object.keys(store.save.owned).length} / ${cards.length}`;
  const wallet = $('#wallet');
  wallet.textContent = String(store.save.wallet);
  wallet.setAttribute('aria-label', `${store.save.wallet} Drachmae`);
}
