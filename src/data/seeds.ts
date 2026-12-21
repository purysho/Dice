import type { AppState, Collection, RollTemplate, TableDie } from '../types';
import { makeDie, makeTableDie, uid } from '../lib/dice';
import { TEMPLATES } from './templates';

export function diceFromTemplate(template: RollTemplate): TableDie[] {
  return template.dice.map((spec) => makeTableDie(spec));
}

export function cloneDie<T extends import('../types').Die>(die: T): T {
  return { ...die, faces: die.faces.map((face) => ({ ...face })) };
}

export function cloneDice<T extends import('../types').Die>(dice: T[]): T[] {
  return dice.map(cloneDie);
}

export function createSeedState(): AppState {
  const story = TEMPLATES[0];

  const character = makeDie({
    name: 'Story Character',
    sides: 10,
    kind: 'text',
    color: 'coral',
    faces: story.dice[0].faces,
  });
  const setting = makeDie({
    name: 'Story Setting',
    sides: 8,
    kind: 'text',
    color: 'cobalt',
    faces: story.dice[1].faces,
  });
  const wildcard = makeDie({
    name: 'Story Wildcard',
    sides: 6,
    kind: 'image',
    color: 'sun',
    faces: story.dice[2].faces,
  });

  const starterDice = [character, setting, wildcard];

  const collection: Collection = {
    id: uid('collection'),
    name: 'My story kit',
    description: 'Three ready-to-roll dice for sparking a story opening.',
    dice: cloneDice(starterDice),
    createdAt: Date.now(),
  };

  return {
    version: 1,
    dice: starterDice,
    collections: [collection],
    table: {
      title: story.name,
      sourceTemplateId: story.id,
      goal: story.goal,
      twists: [...story.twists],
      dice: diceFromTemplate(story),
      noRepeat: false,
      lensId: story.suggestedLens,
      twist: null,
      hasRolled: false,
    },
  };
}
