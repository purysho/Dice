import { describe, expect, it } from 'vitest';
import {
  convertFaces,
  defaultFaces,
  labelForFace,
  makeDie,
  makeTableDie,
  normaliseFaces,
  pickFaceIndex,
  resolveRoll,
} from './dice';
import type { TableDie } from '../types';

function sequence(values: number[]) {
  let cursor = 0;
  return () => values[cursor++ % values.length];
}

describe('pickFaceIndex', () => {
  it('returns a valid face index with a supplied rng', () => {
    expect(pickFaceIndex(6, [], false, sequence([0, 0.5, 0.999])).index).toBe(0);
    expect(pickFaceIndex(6, [], false, sequence([0.5])).index).toBe(3);
    expect(pickFaceIndex(6, [], false, sequence([0.999])).index).toBe(5);
  });

  it('never repeats a face until the cycle is exhausted', () => {
    const seen: number[] = [];
    const picks: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      const pick = pickFaceIndex(6, seen, true, sequence([0]));
      picks.push(pick.index);
      seen.splice(0, seen.length, ...pick.nextSeen);
      expect(pick.cycled).toBe(false);
    }
    expect([...picks].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5]);

    const overflow = pickFaceIndex(6, seen, true, sequence([0.5]));
    expect(overflow.cycled).toBe(true);
    expect(overflow.index).toBe(3);
    expect(overflow.nextSeen).toEqual([3]);
  });

  it('resets the bag for the next cycle after a full cycle is consumed', () => {
    const all = [0, 1, 2, 3, 4, 5];
    const pick = pickFaceIndex(6, all, true, sequence([0]));
    expect(pick.cycled).toBe(true);
    expect(pick.index).toBe(0);
    expect(pick.nextSeen).toEqual([0]);
  });

  it('ignores invalid seen values', () => {
    const pick = pickFaceIndex(4, [9, -2, 1.5], true, sequence([0]));
    expect(pick.index).toBe(0);
    expect(pick.cycled).toBe(false);
  });

  it('works with a d4 and d20', () => {
    for (const sides of [4, 20]) {
      const seen: number[] = [];
      for (let i = 0; i < sides; i += 1) {
        const pick = pickFaceIndex(sides, seen, true, Math.random);
        expect(pick.index).toBeGreaterThanOrEqual(0);
        expect(pick.index).toBeLessThan(sides);
        expect(seen).not.toContain(pick.index);
        seen.splice(0, seen.length, ...pick.nextSeen);
      }
      expect(seen).toHaveLength(sides);
    }
  });
});

describe('resolveRoll', () => {
  const base = (): TableDie[] => [
    makeTableDie({ name: 'A', sides: 6, kind: 'number', color: 'coral' }),
    makeTableDie({ name: 'B', sides: 4, kind: 'number', color: 'mint' }),
  ];

  it('rolls every unlocked die and leaves locked dice alone', () => {
    const dice = base();
    dice[0] = { ...dice[0], locked: true, result: 2, seen: [2] };
    const out = resolveRoll(dice, false, sequence([0.6]));
    expect(out.rolledIds).toEqual([dice[1].id]);
    expect(out.dice[0].result).toBe(2);
    expect(out.dice[1].result).toBe(2);
  });

  it('re-rolls a locked die that has no result yet', () => {
    const dice = base();
    dice[0] = { ...dice[0], locked: true, result: null };
    const out = resolveRoll(dice, false, sequence([0.1]));
    expect(out.rolledIds).toContain(dice[0].id);
    expect(out.dice[0].result).not.toBeNull();
  });

  it('tracks seen faces per die when no-repeat is on', () => {
    const dice = base();
    const out = resolveRoll(dice, true, sequence([0.9]));
    expect(out.dice[0].result).toBe(5);
    expect(out.dice[0].seen).toEqual([5]);
    expect(out.dice[1].seen).toEqual([3]);
    const again = resolveRoll(out.dice, true, sequence([0.9]));
    expect(again.dice[0].result).toBe(4);
    expect(again.dice[1].result).toBe(2);
  });
});

describe('face helpers', () => {
  it('creates the requested number of default faces', () => {
    expect(defaultFaces('number', 20).map((face) => face.value)).toEqual(
      Array.from({ length: 20 }, (_, i) => String(i + 1)),
    );
    expect(defaultFaces('image', 4)).toHaveLength(4);
    expect(defaultFaces('symbol', 6)[0].value).toBe('+');
  });

  it('fills blank faces when saving', () => {
    const faces = normaliseFaces(
      [
        { id: 'a', value: 'hello' },
        { id: 'b', value: '   ' },
      ],
      'text',
      4,
    );
    expect(faces).toHaveLength(4);
    expect(faces[0].value).toBe('hello');
    expect(faces[1].value).toBeTruthy();
    expect(faces[3].value).toBeTruthy();
  });

  it('converts text faces to numbers when possible', () => {
    const faces = convertFaces(
      [
        { id: 'a', value: '12' },
        { id: 'b', value: 'banana' },
      ],
      'number',
      4,
    );
    expect(faces.map((face) => face.value)).toEqual(['12', '2', '3', '4']);
  });

  it('uses readable labels for picture faces', () => {
    const die = makeDie({
      name: 'Pics',
      sides: 4,
      kind: 'image',
      color: 'lilac',
      faces: [
        { value: 'sticker:rocket' },
        { value: 'data:image/png;base64,abc', label: 'my dog' },
      ],
    });
    expect(labelForFace(die, 0)).toBe('a rocket');
    expect(labelForFace(die, 1)).toBe('my dog');
    expect(labelForFace(die, null)).toBe('Ready to roll');
  });
});
