import { Shuffle, Sparkles } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { TableState } from '../types';
import { CHALLENGE_LENSES } from '../data/templates';
import { colorMeta, labelForFace } from '../lib/dice';

interface ResultCardProps {
  table: TableState;
  onSelectLens: (id: string | null) => void;
  onShuffleTwist: () => void;
}

export function ResultCard({ table, onSelectLens, onShuffleTwist }: ResultCardProps) {
  const lens = CHALLENGE_LENSES.find((item) => item.id === table.lensId) ?? null;

  return (
    <aside className="challenge-card" aria-labelledby="challenge-title">
      <header className="challenge-card__head">
        <span className="challenge-card__kicker">
          <Sparkles size={15} aria-hidden="true" />
          Challenge card
        </span>
        <button
          type="button"
          className="twist-btn"
          onClick={onShuffleTwist}
          disabled={!table.hasRolled || table.dice.length === 0}
          title="Add a random twist to the challenge"
        >
          <Shuffle size={14} aria-hidden="true" />
          {table.twist ? 'New twist' : 'Add a twist'}
        </button>
      </header>

      <h2 id="challenge-title" className="challenge-card__title">
        {table.title}
      </h2>

      <ol className={`result-list ${table.hasRolled ? 'has-results' : ''}`}>
        {table.dice.length === 0 && (
          <li className="result-list__empty">Add dice to the table and your results will appear here.</li>
        )}
        {table.dice.map((die) => {
          const meta = colorMeta(die.color);
          const revealed = die.result !== null && table.hasRolled;
          return (
            <li
              key={die.id}
              className={`result-row ${revealed ? 'is-revealed' : ''}`}
              style={{ '--accent': meta.hex, '--accent-soft': meta.soft } as CSSProperties}
            >
              <span className="result-row__dot" aria-hidden="true" />
              <span className="result-row__name">{die.name}</span>
              <span className="result-row__value">
                {revealed ? labelForFace(die, die.result) : 'Roll to reveal'}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="goal-block">
        <span className="goal-block__label">Your challenge</span>
        <p>{table.goal}</p>
      </div>

      {table.twist && table.hasRolled && (
        <div className="twist-note">
          <span className="twist-note__label">Twist</span>
          <p>{table.twist}</p>
        </div>
      )}

      <div className="lens-block">
        <div className="lens-block__head">
          <span className="goal-block__label">Thinking move</span>
          <span className="lens-block__optional">optional</span>
        </div>
        <div className="lens-chips" role="group" aria-label="Choose a thinking move">
          {CHALLENGE_LENSES.map((item) => {
            const active = item.id === table.lensId;
            return (
              <button
                key={item.id}
                type="button"
                className={`lens-chip ${active ? 'is-active' : ''}`}
                aria-pressed={active}
                onClick={() => onSelectLens(active ? null : item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        {lens && (
          <p className="lens-prompt" aria-live="polite">
            <span aria-hidden="true">“</span>
            {lens.prompt}
            <span aria-hidden="true">”</span>
          </p>
        )}
      </div>
    </aside>
  );
}
