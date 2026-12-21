import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Hash,
  Image as ImageIcon,
  Shapes,
  Type,
  Upload,
  X,
} from 'lucide-react';
import type { Die, DieColor, Face, FaceKind, SideCount } from '../types';
import { SIDE_COUNTS } from '../types';
import {
  COLOR_OPTIONS,
  KIND_LABELS,
  SYMBOL_PALETTE,
  convertFaces,
  defaultFaces,
  normaliseFaces,
  resizeFaces,
  uid,
} from '../lib/dice';
import { STICKERS, getSticker } from '../data/stickers';
import { DieGlyph } from './DieGlyph';

interface DieEditorProps {
  /** Existing die when editing, null when creating. */
  initial: Die | null;
  onClose: () => void;
  onSave: (die: Die) => void;
}

const KIND_OPTIONS: { id: FaceKind; icon: typeof Type; hint: string }[] = [
  { id: 'text', icon: Type, hint: 'Words, phrases or questions' },
  { id: 'image', icon: ImageIcon, hint: 'Illustrations or uploaded pictures' },
  { id: 'number', icon: Hash, hint: 'Digits, decimals or negative numbers' },
  { id: 'symbol', icon: Shapes, hint: 'Operators, punctuation or marks' },
];

const KIND_HELP: Record<FaceKind, string> = {
  text: 'Type a word, phrase, question or instruction on every face.',
  image: 'Choose an illustration or upload a picture for every face.',
  number: 'Type a number for each face, or fill them with 1 to N.',
  symbol: 'Tap a face, then choose a symbol below or type your own.',
};

function cloneFaces(faces: Face[]): Face[] {
  return faces.map((face) => ({ ...face }));
}

function stripArticle(label: string): string {
  return label.replace(/^(a|an|the)\s+/i, '');
}

async function fileToSquareDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('That file is not an image. Choose a PNG, JPG or WebP.');
  if (file.size > 5 * 1024 * 1024) throw new Error('That image is over 5 MB. Choose a smaller file.');

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('The image could not be read. Try another file.'));
    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error('The image could not be opened. Try a PNG, JPG or WebP.'));
    element.src = dataUrl;
  });

  // 384 px is plenty for a die face and keeps uploaded pictures small enough
  // for local storage alongside several dice and collections.
  const max = 384;
  const scale = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return dataUrl;
  context.fillStyle = '#fffdf7';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

export function DieEditor({ initial, onClose, onSave }: DieEditorProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [sides, setSides] = useState<SideCount>(initial?.sides ?? 6);
  const [kind, setKind] = useState<FaceKind>(initial?.kind ?? 'text');
  const [color, setColor] = useState<DieColor>(initial?.color ?? 'coral');
  const [faces, setFaces] = useState<Face[]>(() => (initial ? cloneFaces(initial.faces) : defaultFaces('text', 6)));
  const [activeFace, setActiveFace] = useState(0);
  const [pickerIndex, setPickerIndex] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const focusTimer = window.setTimeout(() => nameRef.current?.focus(), 50);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
      window.clearTimeout(focusTimer);
    };
  }, [onClose]);

  const handleSides = (next: SideCount) => {
    if (next === sides) return;
    setSides(next);
    setFaces((current) => resizeFaces(current, kind, next));
    setActiveFace((current) => Math.min(current, next - 1));
    setPickerIndex((current) => (current !== null && current >= next ? null : current));
    setError('');
  };

  const handleKind = (next: FaceKind) => {
    if (next === kind) return;
    setFaces((current) => convertFaces(current, next, sides));
    setKind(next);
    setActiveFace(0);
    setPickerIndex(null);
    setUploadError('');
    setError('');
  };

  const updateFace = (index: number, patch: Partial<Face>) => {
    setFaces((current) => current.map((face, faceIndex) => (faceIndex === index ? { ...face, ...patch } : face)));
    setError('');
  };

  const handleNumberFill = () => {
    setFaces((current) => current.map((face, index) => ({ ...face, value: String(index + 1) })));
    setError('');
  };

  const handleChooseSticker = (stickerId: string) => {
    if (pickerIndex === null) return;
    setFaces((current) =>
      current.map((face, index) =>
        index === pickerIndex ? { ...face, value: `sticker:${stickerId}`, label: undefined } : face,
      ),
    );
    setUploadError('');
    setPickerIndex(null);
  };

  const handleUpload = async (file: File | undefined) => {
    if (!file || pickerIndex === null) return;
    setUploadError('');
    try {
      const dataUrl = await fileToSquareDataUrl(file);
      setFaces((current) =>
        current.map((face, index) => (index === pickerIndex ? { ...face, value: dataUrl, label: undefined } : face)),
      );
      setPickerIndex(null);
    } catch (uploadFailure) {
      setUploadError(uploadFailure instanceof Error ? uploadFailure.message : 'The image could not be used.');
    }
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Give your die a name so you can recognise it in your bag.');
      nameRef.current?.focus();
      return;
    }
    if (trimmed.length > 40) {
      setError('Keep the die name under 40 characters.');
      nameRef.current?.focus();
      return;
    }
    const die: Die = {
      id: initial?.id ?? uid('die'),
      name: trimmed,
      sides,
      kind,
      color,
      faces: normaliseFaces(faces, kind, sides),
    };
    onSave(die);
  };

  const previewFace =
    pickerIndex !== null
      ? faces[pickerIndex]
      : faces.find((face) => face.value.trim() !== '') ?? faces[0];

  const pickerFace = pickerIndex !== null ? faces[pickerIndex] : undefined;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="editor" role="dialog" aria-modal="true" aria-labelledby="editor-title">
        <header className="editor__header">
          <div>
            <span className="eyebrow">{initial ? 'Edit die' : 'New die'}</span>
            <h2 id="editor-title">{initial ? 'Tune up your die' : 'Make a custom die'}</h2>
          </div>
          <button type="button" className="icon-btn icon-btn--lg" onClick={onClose} aria-label="Close editor">
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="editor__body">
          <div className="editor__config">
            <label className="field">
              <span className="field__label">Die name</span>
              <input
                ref={nameRef}
                className="text-input"
                type="text"
                value={name}
                maxLength={40}
                placeholder="e.g. Character, Question, Operation"
                onChange={(event) => {
                  setName(event.target.value);
                  setError('');
                }}
              />
              <span className="field__hint">This appears above the result in your challenge card.</span>
            </label>

            <fieldset className="fieldset">
              <legend className="field__label">Number of sides</legend>
              <div className="segmented segmented--sides">
                {SIDE_COUNTS.map((count) => (
                  <button
                    key={count}
                    type="button"
                    className={count === sides ? 'is-active' : ''}
                    aria-pressed={count === sides}
                    onClick={() => handleSides(count)}
                  >
                    d{count}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="fieldset">
              <legend className="field__label">What goes on the faces?</legend>
              <div className="kind-grid">
                {KIND_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const active = option.id === kind;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      className={`kind-option ${active ? 'is-active' : ''}`}
                      aria-pressed={active}
                      onClick={() => handleKind(option.id)}
                      title={option.hint}
                    >
                      <Icon size={19} aria-hidden="true" />
                      <span>{KIND_LABELS[option.id]}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="fieldset">
              <legend className="field__label">Colour</legend>
              <div className="swatches">
                {COLOR_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`swatch ${color === option.id ? 'is-active' : ''}`}
                    style={{ background: option.hex }}
                    aria-label={option.label}
                    aria-pressed={color === option.id}
                    title={option.label}
                    onClick={() => setColor(option.id)}
                  />
                ))}
              </div>
            </fieldset>

            <div className="editor-preview">
              <DieGlyph sides={sides} kind={kind} face={previewFace} color={color} size="sm" />
              <div>
                <span className="eyebrow">Live preview</span>
                <p>
                  d{sides} · {KIND_LABELS[kind]}
                </p>
              </div>
            </div>
          </div>

          <div className="editor__faces">
            {pickerIndex !== null && pickerFace ? (
              <div className="image-picker">
                <div className="image-picker__top">
                  <button type="button" className="text-btn" onClick={() => setPickerIndex(null)}>
                    <ArrowLeft size={16} aria-hidden="true" />
                    Back to faces
                  </button>
                  <span className="face-pill">Face {pickerIndex + 1}</span>
                </div>
                <h3>Choose a picture</h3>
                <p className="image-picker__intro">
                  Pick an illustration or upload your own. Captions are used on the challenge card so every result
                  can be read aloud.
                </p>

                <div className="image-picker__current">
                  <DieGlyph sides={sides} kind="image" face={pickerFace} color={color} size="sm" />
                  {pickerFace.value.startsWith('data:image/') ? (
                    <label className="field image-picker__caption">
                      <span className="field__label">Caption (optional)</span>
                      <input
                        className="text-input"
                        type="text"
                        maxLength={48}
                        value={pickerFace.label ?? ''}
                        placeholder="e.g. a red double-decker bus"
                        onChange={(event) => updateFace(pickerIndex, { label: event.target.value })}
                      />
                    </label>
                  ) : (
                    <div className="image-picker__note">
                      <strong>{stripArticle(getSticker(pickerFace.value)?.label ?? 'Illustration')}</strong>
                      <span>Ready-made illustration · auto-captioned</span>
                    </div>
                  )}
                </div>

                <div className="sticker-grid" role="group" aria-label="Ready-made illustrations">
                  {STICKERS.map((sticker) => {
                    const Icon = sticker.Icon;
                    const selected = pickerFace.value === `sticker:${sticker.id}`;
                    return (
                      <button
                        key={sticker.id}
                        type="button"
                        className={`sticker-option ${selected ? 'is-active' : ''}`}
                        aria-pressed={selected}
                        onClick={() => handleChooseSticker(sticker.id)}
                        title={sticker.label}
                      >
                        <Icon size={25} strokeWidth={1.9} aria-hidden="true" />
                        <span>{stripArticle(sticker.label)}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="upload-row">
                  <label className="upload-btn">
                    <Upload size={17} aria-hidden="true" />
                    Upload your own image
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(event) => {
                        void handleUpload(event.target.files?.[0]);
                        event.target.value = '';
                      }}
                    />
                  </label>
                  <span className="upload-row__hint">PNG, JPG, WebP or GIF · up to 5 MB · resized automatically</span>
                </div>
                {uploadError && (
                  <p className="form-error" role="alert">
                    {uploadError}
                  </p>
                )}
              </div>
            ) : (
              <>
                <div className="faces-head">
                  <div>
                    <h3>
                      Faces <span className="face-pill">{sides}</span>
                    </h3>
                    <p>{KIND_HELP[kind]}</p>
                  </div>
                  {kind === 'number' && (
                    <button type="button" className="text-btn text-btn--boxed" onClick={handleNumberFill}>
                      Fill with 1–{sides}
                    </button>
                  )}
                </div>

                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}

                <div className={`face-grid face-grid--${kind}`}>
                  {faces.map((face, index) => {
                    const number = index + 1;
                    if (kind === 'image') {
                      const sticker = getSticker(face.value);
                      const isUpload = face.value.startsWith('data:image/');
                      const Icon = sticker?.Icon;
                      const captionPlaceholder = sticker?.label ?? 'a mystery picture';
                      return (
                        <div key={face.id} className="face-tile face-tile--image">
                          <button
                            type="button"
                            className="picture-btn"
                            onClick={() => {
                              setPickerIndex(index);
                              setUploadError('');
                            }}
                            aria-label={`Change picture on face ${number}`}
                          >
                            <span className="picture-btn__preview">
                              {isUpload ? (
                                <img src={face.value} alt="" draggable={false} />
                              ) : Icon ? (
                                <Icon size={25} strokeWidth={1.9} aria-hidden="true" />
                              ) : (
                                <ImageIcon size={25} aria-hidden="true" />
                              )}
                            </span>
                            <span className="picture-btn__text">
                              <strong>Face {number}</strong>
                              <span>{isUpload ? 'Uploaded image' : sticker ? stripArticle(sticker.label) : 'Choose picture'}</span>
                            </span>
                            <span className="picture-btn__change">Change</span>
                          </button>
                          <input
                            className="text-input text-input--caption"
                            type="text"
                            value={face.label ?? ''}
                            maxLength={48}
                            placeholder={`Caption: ${captionPlaceholder}`}
                            aria-label={`Caption for face ${number}`}
                            onChange={(event) => updateFace(index, { label: event.target.value })}
                          />
                        </div>
                      );
                    }

                    if (kind === 'symbol') {
                      return (
                        <div key={face.id} className="face-tile face-tile--symbol">
                          <span className="face-index" aria-hidden="true">
                            {number}
                          </span>
                          <span className="symbol-preview" aria-hidden="true">
                            {face.value || '?'}
                          </span>
                          <input
                            className="text-input text-input--symbol"
                            type="text"
                            value={face.value}
                            maxLength={3}
                            aria-label={`Symbol on face ${number}`}
                            onFocus={() => setActiveFace(index)}
                            onChange={(event) => updateFace(index, { value: event.target.value })}
                          />
                        </div>
                      );
                    }

                    if (kind === 'number') {
                      return (
                        <div key={face.id} className="face-tile">
                          <span className="face-index" aria-hidden="true">
                            {number}
                          </span>
                          <input
                            className="text-input text-input--number"
                            type="number"
                            inputMode="decimal"
                            step="any"
                            value={face.value}
                            aria-label={`Number on face ${number}`}
                            onChange={(event) => updateFace(index, { value: event.target.value })}
                          />
                        </div>
                      );
                    }

                    return (
                      <div key={face.id} className="face-tile">
                        <span className="face-index" aria-hidden="true">
                          {number}
                        </span>
                        <input
                          className="text-input"
                          type="text"
                          value={face.value}
                          maxLength={72}
                          placeholder={`Face ${number} — a word, phrase or question`}
                          aria-label={`Text on face ${number}`}
                          onChange={(event) => updateFace(index, { value: event.target.value })}
                        />
                      </div>
                    );
                  })}
                </div>

                {kind === 'symbol' && (
                  <div className="symbol-palette">
                    <span className="field__label">Quick symbols for face {activeFace + 1}</span>
                    <div className="symbol-palette__grid">
                      {SYMBOL_PALETTE.map((symbol) => (
                        <button
                          key={symbol}
                          type="button"
                          className={`symbol-choice ${faces[activeFace]?.value === symbol ? 'is-active' : ''}`}
                          aria-label={`Use symbol ${symbol} on face ${activeFace + 1}`}
                          onClick={() => updateFace(activeFace, { value: symbol })}
                        >
                          {symbol}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <footer className="editor__footer">
          <p>Saved dice live in My dice on this device.</p>
          <div className="editor__footer-actions">
            <button type="button" className="btn btn--ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn btn--primary" onClick={handleSave}>
              <Check size={18} aria-hidden="true" />
              Save die
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
