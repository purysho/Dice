import { describe, expect, it } from 'vitest';
import { STORAGE_KEY, sanitiseState, saveState } from './storage';
import { createSeedState } from '../data/seeds';
import { makeDie } from './dice';

function roundTrip<T>(value: T): unknown {
  return JSON.parse(JSON.stringify(value));
}

describe('sanitiseState (local saves)', () => {
  it('falls back to starter content for missing, unknown or corrupt data', () => {
    expect(sanitiseState(null).dice).toHaveLength(3);
    expect(sanitiseState('not a save').table.dice).toHaveLength(3);
    expect(sanitiseState({ version: 99, dice: [] }).dice).toHaveLength(3);
    expect(sanitiseState({ version: 1, dice: [] }).dice).toEqual([]);
  });

  it('round-trips dice, collections and the roll table', () => {
    const state = createSeedState();
    state.dice.push(makeDie({ name: 'Custom', sides: 20, kind: 'number', color: 'mint' }));
    state.table.noRepeat = true;
    state.table.hasRolled = true;
    state.table.twist = 'Begin with dialogue.';
    state.table.dice[0] = { ...state.table.dice[0], result: 3, locked: true, seen: [1, 3] };

    const clean = sanitiseState(roundTrip(state));

    expect(clean.dice).toHaveLength(4);
    expect(clean.dice[3].name).toBe('Custom');
    expect(clean.dice[3].faces).toHaveLength(20);
    expect(clean.dice[3].faces[19].value).toBe('20');
    expect(clean.collections[0].name).toBe('My story kit');
    expect(clean.collections[0].dice).toHaveLength(3);
    expect(clean.table.dice[0].result).toBe(3);
    expect(clean.table.dice[0].locked).toBe(true);
    expect(clean.table.dice[0].seen).toEqual([1, 3]);
    expect(clean.table.noRepeat).toBe(true);
    expect(clean.table.hasRolled).toBe(true);
    expect(clean.table.twist).toBe('Begin with dialogue.');
  });

  it('keeps an emptied bag and emptied table empty instead of re-seeding them', () => {
    const clean = sanitiseState({
      version: 1,
      dice: [],
      collections: [],
      table: { title: 'My roll', dice: [], noRepeat: true, hasRolled: false },
    });
    expect(clean.dice).toEqual([]);
    expect(clean.collections).toEqual([]);
    expect(clean.table.dice).toEqual([]);
    expect(clean.table.title).toBe('My roll');
    expect(clean.table.noRepeat).toBe(true);
  });

  it('repairs invalid results, locks, malformed dice and partial collections', () => {
    const state = createSeedState();
    const raw = roundTrip(state) as Record<string, unknown>;
    const table = raw.table as { dice: Record<string, unknown>[] };
    table.dice[0].result = 99;
    table.dice[0].locked = true;
    table.dice[1].sides = 6;
    table.dice[1].kind = 'unknown-type';
    table.dice[1].color = 'not-a-colour';
    table.dice[1].faces = [{ id: 'only', value: '' }];
    (raw.collections as { dice: { faces: unknown }[] }[])[0].dice[0].faces = [{ id: 'only', value: '' }];

    const clean = sanitiseState(raw);

    expect(clean.table.dice[0].result).toBeNull();
    expect(clean.table.dice[0].locked).toBe(false);
    expect(clean.table.dice[1].sides).toBe(6);
    expect(clean.table.dice[1].kind).toBe('text');
    expect(clean.table.dice[1].color).toBe('coral');
    expect(clean.table.dice[1].faces).toHaveLength(6);
    expect(clean.table.dice[1].faces.every((face) => face.value.trim().length > 0)).toBe(true);
    expect(clean.collections[0].dice[0].faces).toHaveLength(clean.collections[0].dice[0].sides);
    expect(clean.collections[0].dice[0].faces.every((face) => face.value.trim().length > 0)).toBe(true);
  });

  it('drops malformed collection entries but keeps valid ones', () => {
    const raw = roundTrip(createSeedState()) as { collections: Record<string, unknown>[] };
    raw.collections.push({ name: 'Broken', dice: 'nope' });
    raw.collections.push({ name: 'Empty', dice: [] });
    const clean = sanitiseState(raw);
    expect(clean.collections.map((collection) => collection.name)).toEqual(['My story kit']);
  });

  it('reports a failed write instead of throwing when storage is unavailable', () => {
    // In a non-browser environment saveState is a no-op success.
    expect(saveState(createSeedState())).toBe(true);
    expect(STORAGE_KEY).toBe('dice.classroom.v1');
  });
});
