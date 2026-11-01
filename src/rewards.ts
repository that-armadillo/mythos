import { toast } from './dom';
import { claimMilestones, CURRENCY } from './economy';
import { persist, store } from './store';

/** Pay any newly met milestones, save, and tell the player. Returns the Drachmae paid. */
export function collectMilestones(): number {
  const paid = claimMilestones(store.save);
  if (!paid.length) return 0;
  persist();
  const total = paid.reduce((sum, m) => sum + m.reward, 0);
  toast(`${paid.length > 2 ? `${paid.length} milestones reached` : paid.map((m) => m.label).join(' · ')} · +${total} ${CURRENCY}`);
  return total;
}
