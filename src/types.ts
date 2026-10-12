import type { SymbolName } from './symbols';

export type Rarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';
export type Category = 'Gods' | 'Heroes' | 'Creatures' | 'Relics' | 'Places';
export type Palette = 'storm-blue' | 'olive-gold' | 'sea-blue' | 'underworld' | 'sun-gold' | 'forest-green' | 'bronze-red';
export type TreatmentName = 'Standard' | 'Adorned' | 'Gilded' | 'Divine';

/** A card as written in a set's data file. */
export interface CardData {
  id: string;
  name: string;
  category: Category;
  rarity: Rarity;
  subtitle: string;
  symbol: SymbolName;
  palette: Palette;
  description: string;
  associations: string;
}

/** A card with the fields derived from its set. */
export interface Card extends CardData {
  setId: string;
  number: number;
}

export interface Treatment {
  name: TreatmentName;
  copies: number;
  description: string;
}

export interface CopyResult {
  before: number;
  after: number;
  isNew: boolean;
  treatmentUnlocked: TreatmentName | null;
}

export interface PackSlot {
  id: string;
  result: CopyResult | null;
}

export interface Save {
  version: 2;
  owned: Record<string, number>;
  pack: PackSlot[] | null;
}
