export function showDialog(el: HTMLDialogElement, html: string): void {
  el.innerHTML = `<button class="dialog-close icon-button" aria-label="Close dialog">×</button>${html}`;
  el.setAttribute('aria-label', el.querySelector('h2')?.textContent || 'Card information');
  el.querySelector<HTMLButtonElement>('.dialog-close')!.onclick = () => el.close();
  el.showModal();
}

/** Close any dialog when its backdrop is clicked. */
export function closeDialogsOnBackdrop(): void {
  for (const d of document.querySelectorAll('dialog')) {
    d.addEventListener('click', (e) => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    });
  }
}
