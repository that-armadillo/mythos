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

export interface Choice {
  label: string;
  next: string;
  /** Card ids; the choice is available when any one is owned. Shown locked otherwise. */
  requires?: string[];
}

export interface Scene {
  id: string;
  title: string;
  /** Paragraphs of narration. */
  text: string[];
  /** Optional real-world context: sources, archaeology, how versions differ. */
  lore?: string;
  /** Card ids shown as the scene's illustration. Keep to the story's own cards. */
  cards?: string[];
  /** Absent on ending scenes. */
  choices?: Choice[];
  /** Set on a scene that ends the story. */
  ending?: string;
}

export interface Story {
  id: string;
  title: string;
  premise: string;
  /** All required to unlock the story. */
  core: string[];
  /** Optional cards that open extra choices, scenes and endings. */
  supporting: string[];
  endings: {
    id: string;
    title: string;
    hint: string;
    /** Cards that help reach it: every group is needed, and one card in a group is enough. */
    needs: string[][];
  }[];
  start: string;
  scenes: Scene[];
}

export interface StoryProgress {
  /** Scene to resume at; null before starting. */
  scene: string | null;
  completed: boolean;
  endings: string[];
  /** The player has seen this story unlocked on the Stories page. */
  seen: boolean;
}

export interface Save {
  version: 3;
  owned: Record<string, number>;
  pack: PackSlot[] | null;
  stories: Record<string, StoryProgress>;
  /** Drachmae available to spend on packs. */
  wallet: number;
  /** Milestone ids already paid out. */
  claims: Record<string, true>;
  /** When the free pack was last taken (ms since epoch); 0 if never. */
  lastFree: number;
  /** Card ids pinned to the Home showcase, in pin order. */
  showcase: string[];
  /** Label of the pack in `pack` ("Free pack", "Premium pack", a themed name), for history. */
  packName: string | null;
  /** Finished packs, newest first. */
  history: PackRecord[];
  /** Daily quest progress; `day` is the local date it belongs to ("" before the first one). */
  quest: { day: string; id: string; progress: number; claimed: boolean };
}

export interface PackRecord {
  /** When the last card was revealed (ms since epoch). */
  at: number;
  name: string;
  cards: { id: string; isNew: boolean }[];
}
