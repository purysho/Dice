import {
  Copy,
  FolderOpen,
  Hash,
  Image as ImageIcon,
  Pencil,
  Play,
  Plus,
  Shapes,
  Trash2,
  Type,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import type { BagTab, Collection, Die } from '../types';
import { KIND_LABELS, colorMeta, labelForFace } from '../lib/dice';
import { DieGlyph } from './DieGlyph';

interface BagViewProps {
  dice: Die[];
  collections: Collection[];
  tab: BagTab;
  onTabChange: (tab: BagTab) => void;
  onNewDie: () => void;
  onEditDie: (die: Die) => void;
  onDuplicateDie: (die: Die) => void;
  onDeleteDie: (die: Die) => void;
  onAddToTable: (die: Die) => void;
  onLoadCollection: (collection: Collection) => void;
  onDeleteCollection: (collection: Collection) => void;
  onGoToRoll: () => void;
}

const KIND_ICONS = { text: Type, image: ImageIcon, number: Hash, symbol: Shapes };

function faceSummary(die: Die): string {
  if (die.kind === 'number') {
    const values = die.faces.map((face) => face.value).join(', ');
    return values.length > 46 ? `${values.slice(0, 46)}…` : values;
  }
  if (die.kind === 'symbol') return die.faces.map((face) => face.value).join('  ');
  const labels = die.faces.slice(0, 3).map((_, index) => labelForFace(die, index));
  return `${labels.join(' · ')}${die.faces.length > 3 ? ` +${die.faces.length - 3} more` : ''}`;
}

export function BagView({
  dice,
  collections,
  tab,
  onTabChange,
  onNewDie,
  onEditDie,
  onDuplicateDie,
  onDeleteDie,
  onAddToTable,
  onLoadCollection,
  onDeleteCollection,
  onGoToRoll,
}: BagViewProps) {
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <span className="eyebrow">Your library</span>
          <h1>Your dice bag</h1>
          <p>Make dice once, then bring them back whenever the lesson needs a spark.</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={onNewDie}>
          <Plus size={19} aria-hidden="true" />
          New die
        </button>
      </header>

      <div className="bag-tabs" role="tablist" aria-label="Dice bag sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'dice'}
          className={tab === 'dice' ? 'is-active' : ''}
          onClick={() => onTabChange('dice')}
        >
          My dice <span>{dice.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'collections'}
          className={tab === 'collections' ? 'is-active' : ''}
          onClick={() => onTabChange('collections')}
        >
          Collections <span>{collections.length}</span>
        </button>
      </div>

      {tab === 'dice' && (
        <>
          {dice.length === 0 ? (
            <div className="empty-panel">
              <div className="empty-panel__art" aria-hidden="true">
                <span className="empty-panel__die empty-panel__die--one">?</span>
                <span className="empty-panel__die empty-panel__die--two">+</span>
              </div>
              <h2>Your bag is empty</h2>
              <p>Create a die with words, pictures, numbers or symbols. It will be saved on this device.</p>
              <button type="button" className="btn btn--primary" onClick={onNewDie}>
                <Plus size={19} aria-hidden="true" />
                Make your first die
              </button>
            </div>
          ) : (
            <div className="bag-grid">
              {dice.map((die) => {
                const meta = colorMeta(die.color);
                const KindIcon = KIND_ICONS[die.kind];
                const style = {
                  '--accent': meta.hex,
                  '--accent-soft': meta.soft,
                  '--accent-ink': meta.ink,
                } as CSSProperties;
                return (
                  <article key={die.id} className="bag-die" style={style}>
                    <div className="bag-die__stage">
                      <DieGlyph sides={die.sides} kind={die.kind} face={die.faces[0]} color={die.color} size="md" />
                      <div className="bag-die__stage-top">
                        <span className="die-card__badge">d{die.sides}</span>
                        <span className="kind-pill">
                          <KindIcon size={13} aria-hidden="true" />
                          {KIND_LABELS[die.kind]}
                        </span>
                      </div>
                    </div>
                    <div className="bag-die__body">
                      <h2>{die.name}</h2>
                      <p className="bag-die__summary" title={die.faces.map((_, index) => labelForFace(die, index)).join(' · ')}>
                        {faceSummary(die)}
                      </p>
                      <div className="bag-die__actions">
                        <button type="button" className="btn btn--small btn--primary" onClick={() => onAddToTable(die)}>
                          <Play size={15} aria-hidden="true" />
                          Add to table
                        </button>
                        <div className="bag-die__icons">
                          <button
                            type="button"
                            className="icon-btn icon-btn--boxed"
                            onClick={() => onEditDie(die)}
                            aria-label={`Edit ${die.name}`}
                            title="Edit die"
                          >
                            <Pencil size={16} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn--boxed"
                            onClick={() => onDuplicateDie(die)}
                            aria-label={`Duplicate ${die.name}`}
                            title="Duplicate die"
                          >
                            <Copy size={16} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn--boxed icon-btn--danger"
                            onClick={() => onDeleteDie(die)}
                            aria-label={`Delete ${die.name}`}
                            title="Delete die"
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}

              <button type="button" className="bag-die bag-die--new" onClick={onNewDie}>
                <span className="bag-die__new-icon" aria-hidden="true">
                  <Plus size={26} />
                </span>
                <strong>Create another die</strong>
                <span>4 to 20 sides · 4 face types</span>
              </button>
            </div>
          )}
        </>
      )}

      {tab === 'collections' && (
        <>
          {collections.length === 0 ? (
            <div className="empty-panel">
              <div className="empty-panel__art" aria-hidden="true">
                <span className="empty-panel__folder" />
              </div>
              <h2>No collections yet</h2>
              <p>Arrange a set of dice on the roll table, then choose “Save collection” to reuse the whole set later.</p>
              <button type="button" className="btn btn--primary" onClick={onGoToRoll}>
                Go to the roll table
              </button>
            </div>
          ) : (
            <div className="collection-grid">
              {collections.map((collection) => {
                const colors = collection.dice.map((die) => colorMeta(die.color).hex);
                return (
                  <article key={collection.id} className="collection-card">
                    <div className="collection-card__strip" aria-hidden="true">
                      {colors.map((color, index) => (
                        <span key={index} style={{ background: color }} />
                      ))}
                    </div>
                    <div className="collection-card__body">
                      <div className="collection-card__top">
                        <span className="collection-card__count">
                          <FolderOpen size={15} aria-hidden="true" />
                          {collection.dice.length} {collection.dice.length === 1 ? 'die' : 'dice'}
                        </span>
                        <button
                          type="button"
                          className="icon-btn icon-btn--boxed icon-btn--danger"
                          aria-label={`Delete collection ${collection.name}`}
                          title="Delete collection"
                          onClick={() => onDeleteCollection(collection)}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                      <h2>{collection.name}</h2>
                      <p>{collection.description || 'A saved set of dice, ready whenever you need it.'}</p>
                      <ul className="collection-card__dice">
                        {collection.dice.map((die) => {
                          const meta = colorMeta(die.color);
                          return (
                            <li key={die.id} style={{ '--dot': meta.hex } as CSSProperties}>
                              <span className="collection-card__dot" aria-hidden="true" />
                              {die.name}
                              <em>d{die.sides}</em>
                            </li>
                          );
                        })}
                      </ul>
                      <button type="button" className="btn btn--dark btn--full" onClick={() => onLoadCollection(collection)}>
                        Load collection
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
