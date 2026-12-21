import { BookmarkPlus, Dices, Lock, LockOpen, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { TableState } from '../types';
import { colorMeta, labelForFace } from '../lib/dice';
import { DieGlyph } from './DieGlyph';

interface DiceTableProps {
  table: TableState;
  rollingIds: Set<string>;
  previewFaces: Record<string, number>;
  onRoll: () => void;
  onToggleLock: (id: string) => void;
  onRemove: (id: string) => void;
  onEdit: (id: string) => void;
  onAdd: () => void;
  onSaveCollection: () => void;
  onToggleNoRepeat: () => void;
  onClearResults: () => void;
}

export function DiceTable({
  table,
  rollingIds,
  previewFaces,
  onRoll,
  onToggleLock,
  onRemove,
  onEdit,
  onAdd,
  onSaveCollection,
  onToggleNoRepeat,
  onClearResults,
}: DiceTableProps) {
  const dice = table.dice;
  const unlocked = dice.filter((die) => !die.locked || die.result === null);
  const isRolling = rollingIds.size > 0;
  const allLocked = dice.length > 0 && unlocked.length === 0;
  const rollLabel = isRolling
    ? 'Rolling…'
    : !dice.length
      ? 'Add a die first'
      : allLocked
        ? 'All dice locked'
        : unlocked.length === dice.length
          ? `Roll ${dice.length} ${dice.length === 1 ? 'die' : 'dice'}`
          : `Roll ${unlocked.length} of ${dice.length}`;

  let hint = 'Lock a result to keep it still.';
  if (isRolling) hint = 'Good luck…';
  else if (allLocked) hint = 'Unlock a die to roll again.';
  else if (!table.hasRolled) hint = 'Press R or tap roll to begin.';
  else if (table.noRepeat) hint = 'No repeats is on — unused faces come first.';

  return (
    <section className="table-mat" aria-labelledby="table-title">
      <div className="table-mat__dots" aria-hidden="true" />
      <header className="table-mat__header">
        <div>
          <span className="table-mat__eyebrow">On the table</span>
          <h2 id="table-title" className="table-mat__title">
            {table.title}
          </h2>
          <p className="table-mat__meta">
            {dice.length} {dice.length === 1 ? 'die' : 'dice'}
            {dice.length > 0 && ` · ${dice.reduce((sum, die) => sum + die.sides, 0)} faces in play`}
          </p>
        </div>
        <div className="table-mat__tools">
          <button
            type="button"
            role="switch"
            aria-checked={table.noRepeat}
            className={`switch ${table.noRepeat ? 'is-on' : ''}`}
            onClick={onToggleNoRepeat}
            title="Avoid showing the same face twice until every face has appeared"
          >
            <span className="switch__track" aria-hidden="true">
              <span className="switch__thumb" />
            </span>
            <span className="switch__label">No repeats</span>
          </button>
          <button
            type="button"
            className="mat-tool"
            onClick={onClearResults}
            disabled={!table.hasRolled || isRolling}
            title="Clear results and start fresh"
          >
            <RotateCcw size={17} aria-hidden="true" />
            <span className="mat-tool__text">Clear</span>
          </button>
          <button
            type="button"
            className="mat-tool mat-tool--accent"
            onClick={onSaveCollection}
            disabled={!dice.length}
            title="Save this table as a reusable collection"
          >
            <BookmarkPlus size={18} aria-hidden="true" />
            <span className="mat-tool__text">Save collection</span>
          </button>
        </div>
      </header>

      {dice.length === 0 ? (
        <div className="table-empty">
          <div className="table-empty__art" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <h3>Nothing on the table yet</h3>
          <p>Add a die from your bag, start from a template, or make a brand-new one.</p>
          <button type="button" className="btn btn--light" onClick={onAdd}>
            <Plus size={18} aria-hidden="true" />
            Add a die
          </button>
        </div>
      ) : (
        <div className="dice-grid">
          {dice.map((die, index) => {
            const meta = colorMeta(die.color);
            const isRollingDie = rollingIds.has(die.id);
            const displayIndex = isRollingDie && previewFaces[die.id] !== undefined ? previewFaces[die.id] : die.result;
            const face = displayIndex !== null && displayIndex !== undefined ? die.faces[displayIndex] : undefined;
            const displayLabel = labelForFace(die, displayIndex ?? null);
            const remaining = Math.max(0, die.sides - die.seen.length);
            const locked = die.locked && die.result !== null;
            const style = {
              '--accent': meta.hex,
              '--accent-soft': meta.soft,
              '--accent-ink': meta.ink,
              '--tilt': `${(index % 2 === 0 ? -1 : 1) * (5 + (index % 3) * 2)}deg`,
              '--roll-delay': `${(index % 4) * -60}ms`,
            } as CSSProperties;

            return (
              <article
                key={die.id}
                className={`die-card ${locked ? 'is-locked' : ''} ${isRollingDie ? 'is-rolling' : ''}`}
                style={style}
                aria-label={`${die.name}, ${die.sides}-sided ${die.kind} die`}
              >
                <div className="die-card__top">
                  <span className="die-card__badge">d{die.sides}</span>
                  <div className="die-card__actions">
                    <button
                      type="button"
                      className={`icon-btn icon-btn--lock ${locked ? 'is-active' : ''}`}
                      onClick={() => onToggleLock(die.id)}
                      disabled={die.result === null || isRolling}
                      aria-pressed={locked}
                      aria-label={locked ? `Unlock ${die.name}` : `Lock ${die.name}`}
                      title={
                        die.result === null
                          ? 'Roll first, then lock the result'
                          : locked
                            ? 'Unlock this die'
                            : 'Lock this result'
                      }
                    >
                      {locked ? <Lock size={16} aria-hidden="true" /> : <LockOpen size={16} aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onEdit(die.id)}
                      disabled={isRolling}
                      aria-label={`Edit ${die.name}`}
                      title="Edit this die"
                    >
                      <Pencil size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--danger"
                      onClick={() => onRemove(die.id)}
                      disabled={isRolling}
                      aria-label={`Remove ${die.name} from the table`}
                      title="Remove from table"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="die-card__stage">
                  <DieGlyph
                    sides={die.sides}
                    kind={die.kind}
                    face={face}
                    color={die.color}
                    rolling={isRollingDie}
                    size="md"
                  />
                </div>

                <div className="die-card__caption">
                  <span className="die-card__name">{die.name}</span>
                  <span className={`die-card__result ${die.result === null && !isRollingDie ? 'is-empty' : ''}`}>
                    {isRollingDie ? 'Rolling…' : die.result === null ? 'Waiting for a roll' : displayLabel}
                  </span>
                </div>

                <div className="die-card__footer">
                  {locked ? (
                    <span className="die-card__status die-card__status--locked">
                      <Lock size={11} aria-hidden="true" /> Held for the next roll
                    </span>
                  ) : table.noRepeat && die.result !== null ? (
                    <span className="die-card__status">
                      {remaining > 0
                        ? `${remaining} fresh ${remaining === 1 ? 'face' : 'faces'} left`
                        : 'Cycle complete — reshuffles next roll'}
                    </span>
                  ) : (
                    <span className="die-card__status die-card__status--quiet">
                      {die.kind === 'image' ? 'Picture die' : die.kind === 'text' ? 'Word die' : die.kind === 'number' ? 'Number die' : 'Symbol die'}
                    </span>
                  )}
                </div>
              </article>
            );
          })}

          <button type="button" className="die-card die-card--add" onClick={onAdd} disabled={isRolling}>
            <span className="die-card__plus" aria-hidden="true">
              <Plus size={24} />
            </span>
            <span className="die-card__add-title">Add a die</span>
            <span className="die-card__add-sub">From your bag or create new</span>
          </button>
        </div>
      )}

      <div className="roll-bar">
        <button
          type="button"
          className={`btn btn--roll ${isRolling ? 'is-rolling' : ''}`}
          onClick={onRoll}
          disabled={isRolling || dice.length === 0 || allLocked}
        >
          <Dices size={23} aria-hidden="true" />
          <span>{rollLabel}</span>
          <kbd>R</kbd>
        </button>
        <p className="roll-bar__hint" aria-live="polite">
          {hint}
        </p>
      </div>
    </section>
  );
}
