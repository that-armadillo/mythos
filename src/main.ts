import { registerAgentTools } from './agent-tools';
import { cleanSave, weights } from './cards';
import { resetCollectionView } from './collection';
import { closeDialogsOnBackdrop, showDialog } from './dialogs';
import { $, toast } from './dom';
import { autoRevealing, cancelPackActivity, compactPack, opening, packScreen } from './pack';
import { navigate } from './router';
import { persist, showSaveWarning, STORAGE_KEY, store } from './store';

const packFocused = () => document.body.classList.contains('pack-focus');

function openSettings(): void {
  if (packFocused()) return;
  const el = $<HTMLDialogElement>('#settings-dialog');
  showDialog(el, `<h2>Collection settings</h2><p>Your progress is saved in this browser on this device.</p><div class="reset-section"><h3>Reset collection</h3><p>Remove all cards, copies and treatments to start again.</p><button class="danger" id="begin-reset">Reset progress</button></div>`);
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
  showDialog($<HTMLDialogElement>('#settings-dialog'), `<h2>Pull probabilities</h2><p>Each of the five cards is drawn independently. Cards within a rarity are equally likely, and a pack may contain duplicates.</p><div class="odds-list">${odds}</div><p class="fine-print">Rarity stays the same. Duplicates automatically unlock Adorned at 15 copies, Gilded at 30, and Divine at 50. Treatments are cosmetic.</p>`);
}

$('#settings').onclick = openSettings;
$('#odds').onclick = openOdds;
closeDialogsOnBackdrop();

compactPack.addEventListener('change', () => {
  if (location.hash === '#pack' && store.save.pack && !opening && !autoRevealing) packScreen();
});
window.addEventListener('hashchange', navigate);
window.addEventListener('pagehide', cancelPackActivity);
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

navigate();
if (store.storageFailed) showSaveWarning();
registerAgentTools();

// Fetch every font weight up front so a late first use (e.g. on the pack summary) can't swap text mid-transition.
for (const w of [400, 500, 600, 700]) for (const f of ['Cormorant Garamond', 'DM Sans']) void document.fonts.load(`${w} 1em "${f}"`);
