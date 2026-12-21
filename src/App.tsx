import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Dices, FolderHeart, LibraryBig, ShieldCheck, TriangleAlert } from 'lucide-react';
import type { AppState, BagTab, Collection, Die, RollTemplate, TableDie, ViewName } from './types';
import { DEFAULT_GOAL, GENERIC_TWISTS } from './data/templates';
import { cloneDice, diceFromTemplate } from './data/seeds';
import { loadState, saveState } from './lib/storage';
import { makeTableDie, randomInt, resolveRoll, uid } from './lib/dice';
import { Logo } from './components/Logo';
import { DiceTable } from './components/DiceTable';
import { ResultCard } from './components/ResultCard';
import { DieEditor } from './components/DieEditor';
import { BagView } from './components/BagView';
import { TemplatesView } from './components/TemplatesView';
import { AddDieDialog, ConfirmDialog, SaveCollectionDialog } from './components/Dialogs';

interface EditorSession {
  die: Die | null;
  mode: 'new' | 'edit';
  origin: 'bag' | 'roll';
  addOnSave: boolean;
}

interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  action: () => void;
}

const NAV_ITEMS: { id: ViewName; label: string; icon: typeof Dices }[] = [
  { id: 'roll', label: 'Roll', icon: Dices },
  { id: 'bag', label: 'My dice', icon: LibraryBig },
  { id: 'templates', label: 'Templates', icon: BookOpen },
];

function stripTableFields(die: TableDie): Die {
  return { id: die.id, name: die.name, sides: die.sides, kind: die.kind, color: die.color, faces: die.faces.map((face) => ({ ...face })) };
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function shuffleItem<T>(items: T[], current: T | null): T {
  if (items.length === 0) return current as T;
  if (items.length === 1) return items[0];
  const pool = current === null ? items : items.filter((item) => item !== current);
  return pool[Math.floor(Math.random() * pool.length)];
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const stateRef = useRef(state);
  const [view, setView] = useState<ViewName>('roll');
  const [bagTab, setBagTab] = useState<BagTab>('dice');
  const [editor, setEditor] = useState<EditorSession | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const [rollingIds, setRollingIds] = useState<Set<string>>(new Set());
  const [previewFaces, setPreviewFaces] = useState<Record<string, number>>({});
  const [storageBlocked, setStorageBlocked] = useState(false);

  const rollTimeout = useRef<number | null>(null);
  const rollInterval = useRef<number | null>(null);
  const toastTimeout = useRef<number | null>(null);
  const storageOkRef = useRef(true);

  const notify = useCallback((message: string) => {
    if (toastTimeout.current) window.clearTimeout(toastTimeout.current);
    setToast({ id: Date.now(), message });
    toastTimeout.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  // Every change to dice, collections or the table is written to this device only.
  useEffect(() => {
    stateRef.current = state;
    const saved = saveState(state);
    if (!saved && storageOkRef.current) {
      notify('Storage is full, so this change could not be saved on this device. Remove a die, collection or uploaded picture, then try again.');
    }
    storageOkRef.current = saved;
    setStorageBlocked(!saved);
  }, [state, notify]);

  useEffect(() => {
    if (!toast) return;
    const currentId = toast.id;
    const timer = window.setTimeout(() => {
      setToast((value) => (value?.id === currentId ? null : value));
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [view]);

  const clearRollTimers = useCallback(() => {
    if (rollTimeout.current) window.clearTimeout(rollTimeout.current);
    if (rollInterval.current) window.clearInterval(rollInterval.current);
    rollTimeout.current = null;
    rollInterval.current = null;
  }, []);

  const cancelActiveRoll = useCallback(() => {
    clearRollTimers();
    setRollingIds(new Set());
    setPreviewFaces({});
  }, [clearRollTimers]);

  useEffect(
    () => () => {
      clearRollTimers();
      if (toastTimeout.current) window.clearTimeout(toastTimeout.current);
    },
    [clearRollTimers],
  );

  const finalizeRoll = useCallback(() => {
    const table = stateRef.current.table;
    const outcome = resolveRoll(table.dice, table.noRepeat);
    setState((prev) => ({
      ...prev,
      table: {
        ...prev.table,
        dice: outcome.dice,
        hasRolled: true,
        twist: null,
      },
    }));
    setRollingIds(new Set());
    setPreviewFaces({});
    clearRollTimers();
    if (outcome.cycledIds.length > 0) {
      notify('Fresh cycle — every face is back in play.');
    }
  }, [clearRollTimers, notify]);

  /**
   * Animate a roll for the given dice snapshot, then resolve the current table.
   * Snapshot lets a newly loaded template start rolling in the same interaction.
   */
  const animateRoll = useCallback(
    (snapshot: TableDie[], noRepeat: boolean) => {
      const unlocked = snapshot.filter((die) => !die.locked || die.result === null);
      if (unlocked.length === 0) return;

      if (prefersReducedMotion()) {
        setState((prev) => {
          const outcome = resolveRoll(prev.table.dice, prev.table.noRepeat);
          return {
            ...prev,
            table: { ...prev.table, dice: outcome.dice, hasRolled: true, twist: null },
          };
        });
        return;
      }

      if (rollTimeout.current) window.clearTimeout(rollTimeout.current);
      if (rollInterval.current) window.clearInterval(rollInterval.current);

      setRollingIds(new Set(unlocked.map((die) => die.id)));
      setPreviewFaces((current) => {
        const next: Record<string, number> = { ...current };
        unlocked.forEach((die) => {
          next[die.id] = randomInt(die.sides);
        });
        return next;
      });

      rollInterval.current = window.setInterval(() => {
        setPreviewFaces((current) => {
          const next = { ...current };
          unlocked.forEach((die) => {
            let value = randomInt(die.sides);
            if (die.sides > 1 && value === next[die.id]) value = (value + 1) % die.sides;
            next[die.id] = value;
          });
          return next;
        });
      }, 85);

      const duration = 900 + Math.min(420, unlocked.length * 55);
      rollTimeout.current = window.setTimeout(finalizeRoll, duration);
      void noRepeat;
    },
    [finalizeRoll],
  );

  const handleRoll = useCallback(() => {
    if (rollingIds.size > 0) return;
    const table = stateRef.current.table;
    animateRoll(table.dice, table.noRepeat);
  }, [animateRoll, rollingIds]);

  // "R" rolls wherever you are on the roll page, unless you are typing or in a dialog.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'r' || event.metaKey || event.ctrlKey || event.altKey) return;
      if (view !== 'roll' || editor || addOpen || saveOpen || confirm) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault();
      handleRoll();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [addOpen, confirm, editor, handleRoll, saveOpen, view]);

  const handleToggleLock = (id: string) => {
    if (rollingIds.size > 0) return;
    setState((prev) => ({
      ...prev,
      table: {
        ...prev.table,
        dice: prev.table.dice.map((die) =>
          die.id === id && die.result !== null ? { ...die, locked: !die.locked } : die,
        ),
      },
    }));
  };

  const handleRemoveDie = (id: string) => {
    if (rollingIds.size > 0) return;
    const removed = stateRef.current.table.dice.find((die) => die.id === id);
    setState((prev) => {
      const dice = prev.table.dice.filter((die) => die.id !== id);
      return {
        ...prev,
        table: {
          ...prev.table,
          dice,
          hasRolled: dice.some((die) => die.result !== null),
        },
      };
    });
    if (removed) notify(`${removed.name} removed from the table.`);
  };

  const handleClearResults = () => {
    if (rollingIds.size > 0) return;
    setState((prev) => ({
      ...prev,
      table: {
        ...prev.table,
        dice: prev.table.dice.map((die) => ({ ...die, result: null, seen: [], locked: false })),
        hasRolled: false,
        twist: null,
      },
    }));
    notify('Table cleared — ready for a fresh roll.');
  };

  const handleToggleNoRepeat = () => {
    const enabling = !stateRef.current.table.noRepeat;
    setState((prev) => ({
      ...prev,
      table: {
        ...prev.table,
        noRepeat: !prev.table.noRepeat,
        dice: !prev.table.noRepeat ? prev.table.dice.map((die) => ({ ...die, seen: [] })) : prev.table.dice,
      },
    }));
    notify(
      enabling
        ? 'No repeats on — every face appears once before any repeat.'
        : 'No repeats off — any face can come up.',
    );
  };

  const handleSelectLens = (lensId: string | null) => {
    setState((prev) => ({ ...prev, table: { ...prev.table, lensId } }));
  };

  const handleShuffleTwist = () => {
    setState((prev) => {
      const pool = prev.table.twists.length > 0 ? prev.table.twists : GENERIC_TWISTS;
      return {
        ...prev,
        table: { ...prev.table, twist: shuffleItem(pool, prev.table.twist) },
      };
    });
  };

  const addDieToTable = (die: Die, announce = true) => {
    const wasEmpty = stateRef.current.table.dice.length === 0;
    setState((prev) => {
      const base = wasEmpty
        ? {
            ...prev.table,
            title: 'My roll',
            sourceTemplateId: null,
            goal: DEFAULT_GOAL,
            twists: [...GENERIC_TWISTS],
            lensId: null,
            twist: null,
            hasRolled: false,
          }
        : prev.table;
      return { ...prev, table: { ...base, dice: [...base.dice, makeTableDie(die)] } };
    });
    if (announce) notify(`${die.name} added to the table.`);
  };

  const handleAddPick = (die: Die) => {
    setAddOpen(false);
    addDieToTable(die);
  };

  const handleAddNewFromDialog = () => {
    setAddOpen(false);
    setEditor({ die: null, mode: 'new', origin: 'roll', addOnSave: true });
  };

  const handleSaveDie = (die: Die) => {
    const session = editor;
    if (!session) return;
    const existsInBag = stateRef.current.dice.some((item) => item.id === die.id);

    setState((prev) => {
      let dice = prev.dice;
      if (existsInBag) {
        dice = prev.dice.map((item) => (item.id === die.id ? die : item));
      } else {
        dice = [...prev.dice, die];
      }

      const tableHasDie = prev.table.dice.some((item) => item.id === die.id);
      let table = prev.table;

      if (session.origin === 'roll') {
        if (session.addOnSave) {
          const wasEmpty = prev.table.dice.length === 0;
          const base = wasEmpty
            ? {
                ...prev.table,
                title: 'My roll',
                sourceTemplateId: null,
                goal: DEFAULT_GOAL,
                twists: [...GENERIC_TWISTS],
                lensId: null,
                twist: null,
                hasRolled: false,
              }
            : prev.table;
          table = { ...base, dice: [...base.dice, makeTableDie(die)] };
        } else if (tableHasDie) {
          const nextDice = prev.table.dice.map((item) => {
            if (item.id !== die.id) return item;
            return { ...makeTableDie(die), locked: false, result: null, seen: [] };
          });
          table = { ...prev.table, dice: nextDice, hasRolled: nextDice.some((item) => item.result !== null), twist: null };
        }
      } else if (tableHasDie) {
        // Keep the roll table in sync when a die it shares with the bag is edited.
        const nextDice = prev.table.dice.map((item) => {
          if (item.id !== die.id) return item;
          return { ...makeTableDie(die), locked: false, result: null, seen: [] };
        });
        table = { ...prev.table, dice: nextDice, hasRolled: nextDice.some((item) => item.result !== null), twist: null };
      }

      return { ...prev, dice, table };
    });

    let message = `“${die.name}” saved to My dice.`;
    if (session.origin === 'roll' && session.addOnSave) message = `“${die.name}” saved and added to the table.`;
    else if (session.mode === 'edit' && existsInBag) message = `“${die.name}” updated.`;
    else if (session.mode === 'edit' && !existsInBag) message = `“${die.name}” updated and saved to My dice.`;
    notify(message);
    setEditor(null);
  };

  const handleDuplicateDie = (die: Die) => {
    const suffix = ' copy';
    const copy: Die = {
      ...die,
      id: uid('die'),
      name: `${die.name.slice(0, 40 - suffix.length)}${suffix}`,
      faces: die.faces.map((face) => ({ ...face, id: uid('face') })),
    };
    setState((prev) => ({ ...prev, dice: [...prev.dice, copy] }));
    notify(`“${copy.name}” added to My dice.`);
  };

  const handleDeleteDie = (die: Die) => {
    setConfirm({
      title: `Delete “${die.name}”?`,
      message:
        'This removes the die from My dice. Copies already on the roll table or inside saved collections stay where they are.',
      confirmLabel: 'Delete die',
      action: () => {
        setState((prev) => ({ ...prev, dice: prev.dice.filter((item) => item.id !== die.id) }));
        notify(`“${die.name}” deleted from My dice.`);
      },
    });
  };

  const handleSaveCollection = (name: string, description: string) => {
    const table = stateRef.current.table;
    const collection: Collection = {
      id: uid('collection'),
      name,
      description: description || DEFAULT_GOAL,
      dice: cloneDice(table.dice.map(stripTableFields)),
      createdAt: Date.now(),
    };
    setState((prev) => ({ ...prev, collections: [collection, ...prev.collections] }));
    setSaveOpen(false);
    notify(`“${name}” saved to Collections.`);
  };

  const handleDeleteCollection = (collection: Collection) => {
    setConfirm({
      title: `Delete “${collection.name}”?`,
      message: 'The collection will be removed from your bag. The original dice in My dice are not affected.',
      confirmLabel: 'Delete collection',
      action: () => {
        setState((prev) => ({
          ...prev,
          collections: prev.collections.filter((item) => item.id !== collection.id),
        }));
        notify(`“${collection.name}” deleted from Collections.`);
      },
    });
  };

  const startTable = (options: {
    title: string;
    sourceTemplateId: string | null;
    goal: string;
    twists: string[];
    dice: TableDie[];
    lensId: string | null;
  }) => {
    cancelActiveRoll();
    const noRepeat = stateRef.current.table.noRepeat;
    setState((prev) => ({
      ...prev,
      table: {
        title: options.title,
        sourceTemplateId: options.sourceTemplateId,
        goal: options.goal,
        twists: options.twists,
        dice: options.dice,
        noRepeat: prev.table.noRepeat,
        lensId: options.lensId,
        twist: null,
        hasRolled: false,
      },
    }));
    setView('roll');
    window.setTimeout(() => animateRoll(options.dice, noRepeat), 160);
  };

  const handleUseTemplate = (template: RollTemplate) => {
    startTable({
      title: template.name,
      sourceTemplateId: template.id,
      goal: template.goal,
      twists: [...template.twists],
      dice: diceFromTemplate(template),
      lensId: template.suggestedLens,
    });
    notify(`${template.name} is on the table — rolling now.`);
  };

  const handleLoadCollection = (collection: Collection) => {
    startTable({
      title: collection.name,
      sourceTemplateId: null,
      goal: collection.description || DEFAULT_GOAL,
      twists: [...GENERIC_TWISTS],
      dice: collection.dice.map((die) => makeTableDie(die)),
      lensId: null,
    });
    notify(`${collection.name} loaded — rolling now.`);
  };

  const handleGoToRoll = () => {
    setView('roll');
  };

  const handleAddToTableFromBag = (die: Die) => {
    addDieToTable(die);
    setBagTab('dice');
    setView('roll');
  };

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="site-header">
        <div className="site-header__inner">
          <button type="button" className="brand-btn" onClick={() => setView('roll')} aria-label="Dice — go to roll table">
            <Logo />
          </button>

          <nav className="main-nav" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`main-nav__item ${view === item.id ? 'is-active' : ''}`}
                  aria-current={view === item.id ? 'page' : undefined}
                  onClick={() => setView(item.id)}
                >
                  <Icon size={17} aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <span
            className={`local-pill ${storageBlocked ? 'is-error' : ''}`}
            role="status"
            aria-live="polite"
            title={
              storageBlocked
                ? 'Device storage is full, so changes are not being saved. Remove a die, collection or uploaded picture and try again.'
                : 'Your dice and collections are stored only in this browser or app, on this device.'
            }
          >
            {storageBlocked ? <TriangleAlert size={16} aria-hidden="true" /> : <ShieldCheck size={16} aria-hidden="true" />}
            <span>{storageBlocked ? 'Storage full' : 'Saved on this device'}</span>
          </span>
        </div>
      </header>

      <main id="main-content" className="main">
        {view === 'roll' && (
          <div className="page page--roll">
            <header className="roll-intro">
              <div className="roll-intro__copy">
                <span className="eyebrow">Custom dice for curious classrooms</span>
                <h1>
                  What will we <span className="scribble">roll into?</span>
                </h1>
                <p>
                  Roll words, pictures, numbers and symbols together — then turn the result into a speaking,
                  thinking or writing challenge.
                </p>
              </div>
              <div className="roll-intro__quick" aria-label="How Dice works">
                <div>
                  <strong>1</strong>
                  <span>Pick or build dice</span>
                </div>
                <i aria-hidden="true" />
                <div>
                  <strong>2</strong>
                  <span>Lock and reroll</span>
                </div>
                <i aria-hidden="true" />
                <div>
                  <strong>3</strong>
                  <span>Read the challenge</span>
                </div>
              </div>
            </header>

            <div className="roll-layout">
              <DiceTable
                table={state.table}
                rollingIds={rollingIds}
                previewFaces={previewFaces}
                onRoll={handleRoll}
                onToggleLock={handleToggleLock}
                onRemove={handleRemoveDie}
                onEdit={(id) => {
                  const die = stateRef.current.table.dice.find((item) => item.id === id);
                  if (die) setEditor({ die: stripTableFields(die), mode: 'edit', origin: 'roll', addOnSave: false });
                }}
                onAdd={() => setAddOpen(true)}
                onSaveCollection={() => setSaveOpen(true)}
                onToggleNoRepeat={handleToggleNoRepeat}
                onClearResults={handleClearResults}
              />
              <ResultCard table={state.table} onSelectLens={handleSelectLens} onShuffleTwist={handleShuffleTwist} />
            </div>

            <section className="roll-tips" aria-label="Teaching ideas">
              <div className="roll-tips__lead">
                <FolderHeart size={22} aria-hidden="true" />
                <div>
                  <strong>One table, many talk moves</strong>
                  <span>Use the same roll for a warm-up, a whole-class discussion or a quick write.</span>
                </div>
              </div>
              <ul>
                <li>
                  <span className="roll-tips__tag">Oracy</span>
                  Give 30 seconds of thinking time, then partners share.
                </li>
                <li>
                  <span className="roll-tips__tag">Writing</span>
                  Project the challenge card as a story or paragraph prompt.
                </li>
                <li>
                  <span className="roll-tips__tag">Revision</span>
                  Lock the dice that worked and reroll the rest.
                </li>
              </ul>
            </section>
          </div>
        )}

        {view === 'bag' && (
          <BagView
            dice={state.dice}
            collections={state.collections}
            tab={bagTab}
            onTabChange={setBagTab}
            onNewDie={() => setEditor({ die: null, mode: 'new', origin: 'bag', addOnSave: false })}
            onEditDie={(die) => setEditor({ die, mode: 'edit', origin: 'bag', addOnSave: false })}
            onDuplicateDie={handleDuplicateDie}
            onDeleteDie={handleDeleteDie}
            onAddToTable={handleAddToTableFromBag}
            onLoadCollection={handleLoadCollection}
            onDeleteCollection={handleDeleteCollection}
            onGoToRoll={handleGoToRoll}
          />
        )}

        {view === 'templates' && (
          <TemplatesView activeTemplateId={state.table.sourceTemplateId} onUseTemplate={handleUseTemplate} />
        )}
      </main>

      <footer className="site-footer">
        <div className="site-footer__inner">
          <span>
            <strong>dice.</strong> Built for classrooms · No accounts · No tracking
          </span>
          <span>Everything you make stays on this device.</span>
        </div>
      </footer>

      {editor && <DieEditor initial={editor.die} onClose={() => setEditor(null)} onSave={handleSaveDie} />}

      {addOpen && (
        <AddDieDialog
          dice={state.dice}
          onPick={handleAddPick}
          onNew={handleAddNewFromDialog}
          onClose={() => setAddOpen(false)}
        />
      )}

      {saveOpen && (
        <SaveCollectionDialog
          defaultName={state.table.title}
          defaultDescription={state.table.goal}
          dieCount={state.table.dice.length}
          onSave={handleSaveCollection}
          onClose={() => setSaveOpen(false)}
        />
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          onClose={() => setConfirm(null)}
          onConfirm={() => {
            confirm.action();
            setConfirm(null);
          }}
        />
      )}

      <div className={`toast ${toast ? 'is-visible' : ''}`} role="status" aria-live="polite">
        {toast && (
          <>
            <span className="toast__icon" aria-hidden="true">
              <Check size={15} />
            </span>
            {toast.message}
          </>
        )}
      </div>
    </div>
  );
}
