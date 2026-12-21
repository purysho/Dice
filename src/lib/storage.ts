import type { AppState, TableDie } from '../types';
import { normaliseFaces } from './dice';
import { createSeedState } from '../data/seeds';

export const STORAGE_KEY = 'dice.classroom.v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Defensive loading: old, partial or hand-edited localStorage should never crash the app. */
export function sanitiseState(raw: unknown): AppState {
  const fallback = createSeedState();
  if (!isRecord(raw) || raw.version !== 1) return fallback;

  const dice = Array.isArray(raw.dice)
    ? raw.dice.flatMap((item) => {
        if (!isRecord(item) || typeof item.name !== 'string') return [];
        const sides = [4, 6, 8, 10, 12, 20].includes(Number(item.sides)) ? (Number(item.sides) as 4 | 6 | 8 | 10 | 12 | 20) : 6;
        const kind = ['text', 'image', 'number', 'symbol'].includes(String(item.kind))
          ? (item.kind as AppState['dice'][number]['kind'])
          : 'text';
        const color = ['coral', 'cobalt', 'mint', 'sun', 'lilac', 'rose', 'ink'].includes(String(item.color))
          ? (item.color as AppState['dice'][number]['color'])
          : 'coral';
        const faces = Array.isArray(item.faces)
          ? item.faces
              .filter(isRecord)
              .map((face) => ({
                id: typeof face.id === 'string' ? face.id : `face-${Math.random().toString(36).slice(2)}`,
                value: typeof face.value === 'string' ? face.value : '',
                label: typeof face.label === 'string' ? face.label : undefined,
              }))
          : [];
        return [
          {
            id: typeof item.id === 'string' ? item.id : `die-${Math.random().toString(36).slice(2)}`,
            name: item.name,
            sides,
            kind,
            color,
            faces: normaliseFaces(faces, kind, sides),
          },
        ];
      })
    : fallback.dice;

  const collections = Array.isArray(raw.collections)
    ? raw.collections.flatMap((item) => {
        if (!isRecord(item) || typeof item.name !== 'string' || !Array.isArray(item.dice)) return [];
        const loaded = sanitiseDiceList(item.dice);
        if (loaded.length === 0) return [];
        return [
          {
            id: typeof item.id === 'string' ? item.id : `collection-${Math.random().toString(36).slice(2)}`,
            name: item.name,
            description: typeof item.description === 'string' ? item.description : '',
            dice: loaded,
            createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
          },
        ];
      })
    : fallback.collections;

  const tableRaw = isRecord(raw.table) ? raw.table : {};
  // An empty array is a meaningful saved state (the teacher emptied the bag or the
  // table), so only fall back to starter content when the list is missing entirely.
  const tableDiceRaw = Array.isArray(tableRaw.dice) ? sanitiseDiceList(tableRaw.dice) : fallback.table.dice;
  const tableDice: TableDie[] = tableDiceRaw.map((die, index) => {
    const source = Array.isArray(tableRaw.dice) && isRecord(tableRaw.dice[index]) ? tableRaw.dice[index] : {};
    const rawResult = typeof source.result === 'number' && Number.isInteger(source.result) ? source.result : null;
    const result = rawResult !== null && rawResult >= 0 && rawResult < die.sides ? rawResult : null;
    const seen = Array.isArray(source.seen)
      ? source.seen.filter((value): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < die.sides)
      : [];
    return { ...die, locked: Boolean(source.locked) && result !== null, result, seen: Array.from(new Set(seen)) };
  });

  return {
    version: 1,
    dice,
    collections,
    table: {
      title: typeof tableRaw.title === 'string' && tableRaw.title.trim() ? tableRaw.title : fallback.table.title,
      sourceTemplateId: typeof tableRaw.sourceTemplateId === 'string' ? tableRaw.sourceTemplateId : null,
      goal: typeof tableRaw.goal === 'string' && tableRaw.goal.trim() ? tableRaw.goal : fallback.table.goal,
      twists: Array.isArray(tableRaw.twists)
        ? tableRaw.twists.filter((value): value is string => typeof value === 'string')
        : [],
      dice: tableDice,
      noRepeat: Boolean(tableRaw.noRepeat),
      lensId: typeof tableRaw.lensId === 'string' ? tableRaw.lensId : null,
      twist: typeof tableRaw.twist === 'string' ? tableRaw.twist : null,
      hasRolled: Boolean(tableRaw.hasRolled) && tableDice.some((die) => die.result !== null),
    },
  };
}

function sanitiseDiceList(value: unknown[]): AppState['dice'] {
  return sanitiseState({ version: 1, dice: value, collections: [] }).dice;
}

export function loadState(): AppState {
  if (typeof window === 'undefined') return createSeedState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    return sanitiseState(JSON.parse(raw));
  } catch {
    return createSeedState();
  }
}

/**
 * Persist the full app state to this device only. Returns false when the browser
 * refuses the write (quota exceeded, storage blocked or disabled) so the UI can
 * warn the teacher instead of silently losing changes on the next launch.
 */
export function saveState(state: AppState): boolean {
  if (typeof window === 'undefined') return true;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore blocked storage.
  }
}
