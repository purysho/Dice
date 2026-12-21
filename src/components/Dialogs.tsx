import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Check, Plus, TriangleAlert, X } from 'lucide-react';
import type { Die } from '../types';
import { KIND_LABELS, colorMeta } from '../lib/dice';
import { DieGlyph } from './DieGlyph';

interface SheetProps {
  title: string;
  eyebrow: string;
  onClose: () => void;
  children: ReactNode;
  width?: 'narrow' | 'medium';
}

function Sheet({ title, eyebrow, onClose, children, width = 'medium' }: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const timer = window.setTimeout(() => {
      const target = panelRef.current?.querySelector<HTMLElement>('[data-autofocus], input, button');
      target?.focus();
    }, 50);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
      window.clearTimeout(timer);
    };
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div ref={panelRef} className={`sheet sheet--${width}`} role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <header className="sheet__header">
          <div>
            <span className="eyebrow">{eyebrow}</span>
            <h2 id="sheet-title">{title}</h2>
          </div>
          <button type="button" className="icon-btn icon-btn--lg" onClick={onClose} aria-label="Close dialog">
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="sheet__body">{children}</div>
      </div>
    </div>
  );
}

interface AddDieDialogProps {
  dice: Die[];
  onPick: (die: Die) => void;
  onNew: () => void;
  onClose: () => void;
}

export function AddDieDialog({ dice, onPick, onNew, onClose }: AddDieDialogProps) {
  return (
    <Sheet title="Add a die to the table" eyebrow="Your dice bag" onClose={onClose}>
      {dice.length === 0 ? (
        <div className="sheet-empty">
          <p>Your bag is empty. Make a die and it will appear on the table straight away.</p>
          <button type="button" className="btn btn--primary" onClick={onNew} data-autofocus>
            <Plus size={18} aria-hidden="true" />
            Create a die
          </button>
        </div>
      ) : (
        <>
          <div className="pick-list">
            {dice.map((die) => {
              const meta = colorMeta(die.color);
              return (
                <button
                  key={die.id}
                  type="button"
                  className="pick-row"
                  onClick={() => onPick(die)}
                  data-autofocus
                >
                  <span className="pick-row__glyph" style={{ background: meta.soft }}>
                    <DieGlyph sides={die.sides} kind={die.kind} face={die.faces[0]} color={die.color} size="sm" />
                  </span>
                  <span className="pick-row__text">
                    <strong>{die.name}</strong>
                    <span>
                      d{die.sides} · {KIND_LABELS[die.kind]}
                    </span>
                  </span>
                  <span className="pick-row__action">
                    <Plus size={17} aria-hidden="true" />
                    Add
                  </span>
                </button>
              );
            })}
          </div>
          <button type="button" className="btn btn--ghost btn--full sheet__secondary" onClick={onNew}>
            <Plus size={18} aria-hidden="true" />
            Create a new die instead
          </button>
        </>
      )}
    </Sheet>
  );
}

interface SaveCollectionDialogProps {
  defaultName: string;
  defaultDescription: string;
  dieCount: number;
  onSave: (name: string, description: string) => void;
  onClose: () => void;
}

export function SaveCollectionDialog({
  defaultName,
  defaultDescription,
  dieCount,
  onSave,
  onClose,
}: SaveCollectionDialogProps) {
  const [name, setName] = useState(defaultName);
  const [description, setDescription] = useState(defaultDescription);
  const [error, setError] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Give this collection a name.');
      return;
    }
    onSave(trimmed, description.trim());
  };

  return (
    <Sheet title="Save this collection" eyebrow={`${dieCount} ${dieCount === 1 ? 'die' : 'dice'} on the table`} onClose={onClose}>
      <form className="sheet-form" onSubmit={submit}>
        <label className="field">
          <span className="field__label">Collection name</span>
          <input
            className="text-input"
            type="text"
            value={name}
            maxLength={48}
            placeholder="e.g. Friday story starters"
            data-autofocus
            onChange={(event) => {
              setName(event.target.value);
              setError('');
            }}
          />
        </label>
        <label className="field">
          <span className="field__label">Challenge goal</span>
          <textarea
            className="text-area"
            value={description}
            maxLength={220}
            rows={3}
            placeholder="What should students do with the results?"
            onChange={(event) => setDescription(event.target.value)}
          />
          <span className="field__hint">This becomes the challenge shown on the card whenever you load the collection.</span>
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="sheet-form__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            <Check size={18} aria-hidden="true" />
            Save collection
          </button>
        </div>
      </form>
    </Sheet>
  );
}

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose }: ConfirmDialogProps) {
  return (
    <Sheet title={title} eyebrow="Please confirm" onClose={onClose} width="narrow">
      <div className="confirm-body">
        <span className="confirm-body__icon" aria-hidden="true">
          <TriangleAlert size={22} />
        </span>
        <p>{message}</p>
      </div>
      <div className="sheet-form__actions">
        <button type="button" className="btn btn--ghost" onClick={onClose} data-autofocus>
          Keep it
        </button>
        <button type="button" className="btn btn--danger" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Sheet>
  );
}
