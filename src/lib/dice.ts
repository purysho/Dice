import type { Die, DieColor, Face, FaceKind, SideCount, TableDie } from '../types';
import { getSticker } from '../data/stickers';

export const COLOR_OPTIONS: {
  id: DieColor;
  label: string;
  hex: string;
  soft: string;
  ink: string;
  on: string;
  shade: string;
}[] = [
  { id: 'coral', label: 'Coral', hex: '#ff5a36', soft: '#ffe4db', ink: '#9c2c12', on: '#ffffff', shade: '#d93b19' },
  { id: 'sun', label: 'Sunflower', hex: '#ffc53d', soft: '#fff1c9', ink: '#7a5100', on: '#2a1c00', shade: '#e6a514' },
  { id: 'mint', label: 'Mint', hex: '#2dbe8c', soft: '#d8f6ea', ink: '#0c6449', on: '#073b2b', shade: '#14956a' },
  { id: 'cobalt', label: 'Cobalt', hex: '#4f7cff', soft: '#dde7ff', ink: '#1b3fa8', on: '#ffffff', shade: '#2d59d9' },
  { id: 'lilac', label: 'Lilac', hex: '#a98cff', soft: '#ebe4ff', ink: '#5130b0', on: '#211046', shade: '#8767e8' },
  { id: 'rose', label: 'Rose', hex: '#ff7fa2', soft: '#ffe0e9', ink: '#9d284d', on: '#400d1e', shade: '#e45a80' },
  { id: 'ink', label: 'Ink', hex: '#28336a', soft: '#e1e5f2', ink: '#172044', on: '#fff8e7', shade: '#101738' },
];

export function colorMeta(color: DieColor) {
  return COLOR_OPTIONS.find((option) => option.id === color) ?? COLOR_OPTIONS[0];
}

export const KIND_LABELS: Record<FaceKind, string> = {
  text: 'Words',
  image: 'Pictures',
  number: 'Numbers',
  symbol: 'Symbols',
};

export const SYMBOL_PALETTE = ['+', '−', '×', '÷', '=', '?', '!', '<', '>', '%', 'π', '√', '∞', '★', '♥', '☀', '☁', '→'];

const FALLBACK_STICKERS = [
  'sticker:rocket',
  'sticker:key',
  'sticker:crown',
  'sticker:umbrella',
  'sticker:gift',
  'sticker:guitar',
  'sticker:cat',
  'sticker:ghost',
  'sticker:house',
  'sticker:tree',
  'sticker:sun',
  'sticker:moon',
  'sticker:cloud',
  'sticker:anchor',
  'sticker:bell',
  'sticker:camera',
  'sticker:compass',
  'sticker:clock',
  'sticker:globe',
  'sticker:map',
];

let idCounter = 0;

export function uid(prefix = 'id'): string {
  idCounter += 1;
  const random = Math.random().toString(36).slice(2, 9);
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}-${random}`;
}

/** Cryptographically strong integer in [0, max). Falls back to Math.random if unavailable. */
export function randomInt(max: number, rng: () => number = defaultRng): number {
  if (max <= 0) return 0;
  return Math.floor(rng() * max);
}

function defaultRng(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bucket = new Uint32Array(1);
    crypto.getRandomValues(bucket);
    return bucket[0] / 4294967296;
  }
  return Math.random();
}

export function defaultFaces(kind: FaceKind, sides: number): Face[] {
  return Array.from({ length: sides }, (_, index) => {
    let value = '';
    if (kind === 'number') value = String(index + 1);
    if (kind === 'symbol') value = SYMBOL_PALETTE[index % SYMBOL_PALETTE.length];
    if (kind === 'image') value = FALLBACK_STICKERS[index % FALLBACK_STICKERS.length];
    return { id: uid('face'), value };
  });
}

/** Resize a face list while keeping existing entries. */
export function resizeFaces(faces: Face[], kind: FaceKind, sides: number): Face[] {
  const defaults = defaultFaces(kind, sides);
  return Array.from({ length: sides }, (_, index) => {
    const existing = faces[index];
    if (!existing) return defaults[index];
    if (!existing.value.trim()) return { ...existing, value: defaults[index].value };
    return existing;
  });
}

/** Convert faces when the teacher switches face type, keeping what still makes sense. */
export function convertFaces(faces: Face[], nextKind: FaceKind, sides: number): Face[] {
  const defaults = defaultFaces(nextKind, sides);
  return Array.from({ length: sides }, (_, index) => {
    const existing = faces[index];
    const fallback = defaults[index];
    if (!existing) return fallback;
    const raw = existing.value.trim();
    const id = existing.id || uid('face');

    if (nextKind === 'text') {
      if (existing.value.startsWith('sticker:')) {
        return { id, value: existing.label ?? getSticker(existing.value)?.label ?? '' };
      }
      return { id, value: existing.value, label: existing.label };
    }
    if (nextKind === 'number') {
      const numeric = Number(raw.replace('−', '-'));
      return { id, value: raw !== '' && Number.isFinite(numeric) ? String(numeric) : fallback.value };
    }
    if (nextKind === 'symbol') {
      return { id, value: raw !== '' && raw.length <= 3 ? raw : fallback.value };
    }
    // Pictures: keep image values, turn short words into labels on a default sticker.
    if (existing.value.startsWith('sticker:') || existing.value.startsWith('data:image/')) {
      return { id, value: existing.value, label: existing.label };
    }
    return { id, value: fallback.value, label: existing.label || (raw !== '' && raw.length <= 40 ? raw : undefined) };
  });
}

/** Make sure a saved die has exactly `sides` usable faces. */
export function normaliseFaces(faces: Face[], kind: FaceKind, sides: number): Face[] {
  const defaults = defaultFaces(kind, sides);
  return Array.from({ length: sides }, (_, index) => {
    const existing = faces[index];
    const fallback = defaults[index];
    const fallbackFace =
      kind === 'text' && !fallback.value.trim() ? { ...fallback, value: `Idea ${index + 1}` } : fallback;
    if (!existing || !existing.value.trim()) return fallbackFace;
    const face: Face = { id: existing.id || uid('face'), value: existing.value.trim() };
    if (kind === 'image') {
      face.label = existing.label?.trim() || getSticker(existing.value)?.label;
      if (existing.value.startsWith('data:image/') && !face.label) face.label = 'a mystery picture';
    }
    return face;
  });
}

export interface DieSpec {
  name: string;
  sides: SideCount;
  kind: FaceKind;
  color: DieColor;
  faces?: { value: string; label?: string }[];
}

export function makeDie(spec: DieSpec): Die {
  const defaults = defaultFaces(spec.kind, spec.sides);
  const faces: Face[] = defaults.map((fallback, index) => {
    const given = spec.faces?.[index];
    const value = given?.value?.trim() || fallback.value;
    const face: Face = { id: fallback.id, value };
    const label = given?.label?.trim() || (spec.kind === 'image' ? getSticker(value)?.label : undefined);
    if (spec.kind === 'image') face.label = label || (value.startsWith('data:image/') ? 'a mystery picture' : 'a picture');
    return face;
  });
  return {
    id: uid('die'),
    name: spec.name.trim() || 'Untitled die',
    sides: spec.sides,
    kind: spec.kind,
    color: spec.color,
    faces,
  };
}

export function makeTableDie(spec: DieSpec | Die): TableDie {
  const die = 'id' in spec ? spec : makeDie(spec);
  return {
    ...die,
    faces: die.faces.map((face) => ({ ...face })),
    locked: false,
    result: null,
    seen: [],
  };
}

export function labelForFace(die: Pick<Die, 'kind' | 'faces'>, index: number | null): string {
  if (index === null) return 'Ready to roll';
  const face = die.faces[index];
  if (!face) return 'Ready to roll';
  if (die.kind !== 'image') return face.value;
  return face.label || getSticker(face.value)?.label || (face.value.startsWith('data:image/') ? 'a mystery picture' : 'a picture');
}

export interface PickResult {
  index: number;
  nextSeen: number[];
  /** True when the no-repeat bag was empty and has started a fresh cycle. */
  cycled: boolean;
}

/** Pick an index, optionally avoiding faces already used in the current cycle. */
export function pickFaceIndex(sides: number, seen: number[], noRepeat: boolean, rng = defaultRng): PickResult {
  const safeSides = Math.max(1, sides);
  if (!noRepeat) return { index: Math.floor(rng() * safeSides), nextSeen: [], cycled: false };

  const used = new Set(seen.filter((index) => Number.isInteger(index) && index >= 0 && index < safeSides));
  const remaining: number[] = [];
  for (let index = 0; index < safeSides; index += 1) {
    if (!used.has(index)) remaining.push(index);
  }
  const cycled = remaining.length === 0;
  const pool = cycled ? Array.from({ length: safeSides }, (_, index) => index) : remaining;
  const index = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
  return { index, nextSeen: [...(cycled ? [] : [...used]), index], cycled };
}

/** Resolve one roll on the table, respecting locks. Pure so it can be unit tested. */
export function resolveRoll(
  dice: TableDie[],
  noRepeat: boolean,
  rng = defaultRng,
): { dice: TableDie[]; rolledIds: string[]; cycledIds: string[] } {
  const rolledIds: string[] = [];
  const cycledIds: string[] = [];
  const next = dice.map((die) => {
    if (die.locked && die.result !== null) return die;
    const pick = pickFaceIndex(die.sides, die.seen, noRepeat, rng);
    rolledIds.push(die.id);
    if (pick.cycled) cycledIds.push(die.id);
    return { ...die, result: pick.index, seen: pick.nextSeen };
  });
  return { dice: next, rolledIds, cycledIds };
}

export function totalFaces(dice: Pick<Die, 'sides'>[]): number {
  return dice.reduce((sum, die) => sum + die.sides, 0);
}
