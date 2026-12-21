export type SideCount = 4 | 6 | 8 | 10 | 12 | 20;
export type FaceKind = 'text' | 'image' | 'number' | 'symbol';
export type DieColor = 'coral' | 'cobalt' | 'mint' | 'sun' | 'lilac' | 'rose' | 'ink';

export const SIDE_COUNTS: SideCount[] = [4, 6, 8, 10, 12, 20];

export interface Face {
  id: string;
  /** Text, numeric string, symbol or (for image faces) a data URL / `sticker:<id>` key. */
  value: string;
  /** Spoken/written label used in the challenge card. Especially useful for images. */
  label?: string;
}

export interface Die {
  id: string;
  name: string;
  sides: SideCount;
  kind: FaceKind;
  color: DieColor;
  faces: Face[];
}

export interface TableDie extends Die {
  locked: boolean;
  /** Index of the face showing on the table, or null before the first roll. */
  result: number | null;
  /** Faces already used in the current no-repeat cycle. */
  seen: number[];
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  dice: Die[];
  createdAt: number;
}

export interface TemplateDie {
  name: string;
  sides: SideCount;
  kind: FaceKind;
  color: DieColor;
  faces: { value: string; label?: string }[];
}

export interface RollTemplate {
  id: string;
  name: string;
  subject: string;
  tagline: string;
  goal: string;
  accent: DieColor;
  twists: string[];
  suggestedLens: string | null;
  dice: TemplateDie[];
}

export interface ChallengeLens {
  id: string;
  label: string;
  prompt: string;
}

export interface TableState {
  title: string;
  sourceTemplateId: string | null;
  goal: string;
  twists: string[];
  dice: TableDie[];
  noRepeat: boolean;
  lensId: string | null;
  twist: string | null;
  hasRolled: boolean;
}

export interface AppState {
  version: 1;
  dice: Die[];
  collections: Collection[];
  table: TableState;
}

export type ViewName = 'roll' | 'bag' | 'templates';
export type BagTab = 'dice' | 'collections';
