import { registerAgentTools } from './agent-tools';
import { cleanSave, PACK_SIZE_WORD, TREATMENT_COPIES, weights } from './cards';
import { resetCollectionView } from './collection';
import { closeDialogsOnBackdrop, showDialog } from './dialogs';
import { $, toast } from './dom';
import { CARD_PRICE, CURRENCY, DUPLICATE_VALUE, FREE_PACK_HOURS, premiumPack, SPECIAL_PRICE, standardPack } from './economy';
import { autoRevealing, cancelPackActivity, compactPack, opening, packScreen } from './pack';
import { collectMilestones } from './rewards';
import { navigate } from './router';
import { exportSave, parseImport, persist, showSaveWarning, STORAGE_KEY, store } from './store';

const packFocused = () => document.body.classList.contains('pack-focus');

function openSettings(): void {
  if (packFocused()) return;
  const el = $<HTMLDialogElement>('#settings-dialog');
  showDialog(el, `<h2>Collection settings</h2><p>Your progress is saved in this browser on this device.</p><div class="backup-section"><h3>Back up</h3><p>Download your collection as a file, or restore one. Restoring replaces what you have now.</p><div class="dialog-actions"><button class="secondary" id="export-save">Export save</button><button class="secondary" id="import-save">Import save</button></div><input type="file" id="import-file" accept="application/json,.json" hidden></div><div class="reset-section"><h3>Reset collection</h3><p>Remove all cards, copies and treatments to start again.</p><button class="danger" id="begin-reset">Reset progress</button></div>`);
  $('#export-save').onclick = () => {
    const url = URL.createObjectURL(new Blob([exportSave(store.save)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `mythos-save-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
    // Safari can start the download after click() returns, so keep the URL alive for a while.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const fileInput = $<HTMLInputElement>('#import-file');
  $('#import-save').onclick = () => fileInput.click();
  fileInput.onchange = async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    const imported = parseImport(await file.text());
    if (!imported) return toast('That file is not a Mythos save.');
    const n = Object.keys(imported.owned).length;
    el.querySelector('.backup-section')!.innerHTML = `<h3>Replace your collection?</h3><p>This file has ${n} different card${n === 1 ? '' : 's'}. Your current collection will be overwritten.</p><div class="dialog-actions"><button class="secondary" id="cancel-import">Keep current</button><button class="danger" id="confirm-import">Import</button></div>`;
    $('#cancel-import').onclick = () => el.close();
    $('#confirm-import').onclick = () => {
      store.save = imported;
      collectMilestones();
      persist();
      el.close();
      resetCollectionView();
      location.hash = 'home';
      navigate();
      toast('Save imported.');
    };
  };
  $('#begin-reset').onclick = () => {
    el.querySelector('.reset-section')!.innerHTML = '<h3>Reset your collection?</h3><p>This will permanently remove your local collection and unfinished pack.</p><div class="dialog-actions"><button class="secondary" id="cancel-reset">Keep collection</button><button class="danger" id="confirm-reset">Reset everything</button></div>';
    $('#cancel-reset').onclick = () => el.close();
    $('#confirm-reset').onclick = () => {
      store.save = cleanSave(null);
      persist();
      el.close();
      resetCollectionView();
      location.hash = 'home';
      navigate();
      toast('Collection reset. A new journey awaits.');
    };
  };
}

function openOdds(): void {
  if (packFocused()) return;
  const odds = Object.entries(weights).map(([r, w]) => `<div><span class="odds-${r.toLowerCase()}">${r}</span><strong>${w}%</strong></div>`).join('');
  showDialog($<HTMLDialogElement>('#settings-dialog'), `<h2>Pull probabilities</h2><p>Each of the ${PACK_SIZE_WORD.toLowerCase()} cards is drawn independently. Cards within a rarity are equally likely, and a pack may contain duplicates.</p><div class="odds-list">${odds}</div><p>Packs cost ${CURRENCY}: standard ${standardPack().price}, premium ${premiumPack().price} (one card guaranteed Epic or better), themed limited packs ${SPECIAL_PRICE}. A free standard pack arrives every ${FREE_PACK_HOURS} hours. A card you already own pays ${Object.entries(DUPLICATE_VALUE).map(([r, v]) => `${v} for ${r}`).join(', ')}. A card you are missing can be bought from its page in the collection: ${Object.entries(CARD_PRICE).map(([r, v]) => `${v} for ${r}`).join(', ')}. Themed packs and the premium guarantee draw from the same odds, scaled to the rarities available.</p><p class="fine-print">Rarity stays the same. Duplicates automatically unlock the Adorned, Gilded and Divine treatments. Copies needed: ${Object.entries(TREATMENT_COPIES).map(([r, [, ...n]]) => `${r} ${n.join(' / ')}`).join(', ')}. Treatments are cosmetic.</p>`);
}

$('#settings').onclick = openSettings;
$('#odds').onclick = openOdds;
closeDialogsOnBackdrop();

compactPack.addEventListener('change', () => {
  if (location.hash === '#pack' && store.save.pack && !opening && !autoRevealing) packScreen();
});
window.addEventListener('hashchange', navigate);
window.addEventListener('pagehide', cancelPackActivity);
// Restored from the back/forward cache: pagehide stopped any opening half-way, so draw the screen afresh.
window.addEventListener('pageshow', (e) => {
  if (e.persisted) navigate();
});
window.addEventListener('storage', (e) => {
  if (e.key !== STORAGE_KEY) return;
  try {
    cancelPackActivity();
    store.save = cleanSave(JSON.parse(e.newValue || 'null'));
    navigate();
    toast('Collection updated from another tab.');
  } catch {
    // Ignore malformed data written by another tab.
  }
});

collectMilestones();
navigate();
if (store.storageFailed) showSaveWarning();
registerAgentTools();

// Fetch every font weight up front so a late first use (e.g. on the pack summary) can't swap text mid-transition.
for (const w of [400, 500, 600, 700]) for (const f of ['Cormorant Garamond', 'DM Sans']) void document.fonts.load(`${w} 1em "${f}"`);

// Installable app and offline play. Production only, so the dev server is never served from a cache.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    // The game works without it, just not offline.
  });
}
