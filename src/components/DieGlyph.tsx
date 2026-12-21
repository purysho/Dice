import { useId } from 'react';
import type { CSSProperties } from 'react';
import type { DieColor, Face, FaceKind, SideCount } from '../types';
import { colorMeta, labelForFace } from '../lib/dice';
import { getSticker } from '../data/stickers';

interface DieGlyphProps {
  sides: SideCount;
  kind: FaceKind;
  face?: Face;
  color: DieColor;
  rolling?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const DODECAGON = Array.from({ length: 12 }, (_, index) => {
  const angle = (Math.PI * 2 * index) / 12 - Math.PI / 2 + Math.PI / 12;
  return `${(80 + Math.cos(angle) * 68).toFixed(1)},${(80 + Math.sin(angle) * 68).toFixed(1)}`;
}).join(' ');

const SHAPES: Record<Exclude<SideCount, 6>, string> = {
  4: '80,18 142,132 18,132',
  8: '80,12 146,80 80,148 14,80',
  10: '80,12 132,48 114,140 46,140 28,48',
  12: DODECAGON,
  20: '80,12 132,42 132,118 80,148 28,118 28,42',
};

export function DieGlyph({
  sides,
  kind,
  face,
  color,
  rolling = false,
  size = 'md',
  className = '',
}: DieGlyphProps) {
  const gradientId = useId().replace(/:/g, '');
  const meta = colorMeta(color);

  let aria = 'Die waiting to roll';
  if (face) {
    const displayDie = { kind, faces: [face] };
    aria = `${sides}-sided ${kind} die showing ${labelForFace(displayDie, 0)}`;
  }

  const content = (() => {
    if (!face) return <span className="die-glyph__unknown">?</span>;
    if (kind === 'image') {
      const sticker = getSticker(face.value);
      if (face.value.startsWith('data:image/')) {
        return <img className="die-glyph__photo" src={face.value} alt={face.label || 'Uploaded picture'} draggable={false} />;
      }
      if (sticker) {
        const Icon = sticker.Icon;
        return <Icon className="die-glyph__icon" strokeWidth={1.9} aria-hidden="true" />;
      }
      return <span className="die-glyph__unknown">?</span>;
    }
    const text = face.value || '?';
    const length = text.length;
    const lengthClass = kind === 'text' ? (length > 32 ? 'is-long' : length > 16 ? 'is-medium' : '') : '';
    return <span className={`die-glyph__text die-glyph__text--${kind} ${lengthClass}`}>{text}</span>;
  })();

  return (
    <div
      className={`die-glyph die-glyph--${size} die-glyph--d${sides} ${rolling ? 'is-rolling' : ''} ${className}`}
      style={{ '--die-on': meta.on } as CSSProperties}
      role="img"
      aria-label={aria}
    >
      <svg className="die-glyph__shape" viewBox="0 0 160 160" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={meta.hex} />
            <stop offset="100%" stopColor={meta.shade} />
          </linearGradient>
        </defs>
        {sides === 6 ? (
          <>
            <rect x="22" y="22" width="116" height="116" rx="27" fill={`url(#${gradientId})`} />
            <rect
              x="33"
              y="33"
              width="94"
              height="94"
              rx="19"
              fill="none"
              stroke="rgba(255,255,255,0.32)"
              strokeWidth="2.5"
              strokeDasharray="2 7"
              strokeLinecap="round"
            />
          </>
        ) : (
          <polygon
            points={SHAPES[sides as Exclude<SideCount, 6>]}
            fill={`url(#${gradientId})`}
            stroke={meta.shade}
            strokeWidth="11"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <span className="die-glyph__content">{content}</span>
    </div>
  );
}
