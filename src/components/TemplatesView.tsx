import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { RollTemplate } from '../types';
import { SUBJECTS, TEMPLATES } from '../data/templates';
import { colorMeta } from '../lib/dice';
import { DieGlyph } from './DieGlyph';

interface TemplatesViewProps {
  activeTemplateId: string | null;
  onUseTemplate: (template: RollTemplate) => void;
}

export function TemplatesView({ activeTemplateId, onUseTemplate }: TemplatesViewProps) {
  const [subject, setSubject] = useState('All');
  const visible = subject === 'All' ? TEMPLATES : TEMPLATES.filter((template) => template.subject === subject);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <span className="eyebrow">Lesson starters</span>
          <h1>Templates that get everyone talking</h1>
          <p>Pick a ready-made set, roll all the dice at once, then make it yours.</p>
        </div>
      </header>

      <div className="filter-row" role="group" aria-label="Filter templates by subject">
        {SUBJECTS.map((item) => (
          <button
            key={item}
            type="button"
            className={`filter-chip ${subject === item ? 'is-active' : ''}`}
            aria-pressed={subject === item}
            onClick={() => setSubject(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="empty-panel">
          <h2>No templates for this subject yet</h2>
          <p>Build your own set on the roll table and save it as a collection.</p>
        </div>
      ) : (
        <div className="template-grid">
          {visible.map((template) => {
            const meta = colorMeta(template.accent);
            const active = template.id === activeTemplateId;
            const style = {
              '--accent': meta.hex,
              '--accent-soft': meta.soft,
              '--accent-ink': meta.ink,
              '--accent-shade': meta.shade,
              '--accent-on': meta.on,
            } as CSSProperties;
            return (
              <article key={template.id} className={`template-card ${active ? 'is-active' : ''}`} style={style}>
                <div className="template-card__art">
                  <span className="template-card__subject">{template.subject}</span>
                  <div className="template-card__dice" aria-hidden="true">
                    {template.dice.map((die, index) => (
                      <div key={`${die.name}-${index}`} className={`template-card__die template-card__die--${index + 1}`}>
                        <DieGlyph
                          sides={die.sides}
                          kind={die.kind}
                          face={{ id: `preview-${index}`, value: die.faces[0]?.value ?? '', label: die.faces[0]?.label }}
                          color={die.color}
                          size="sm"
                        />
                      </div>
                    ))}
                  </div>
                  <span className="template-card__count">
                    {template.dice.length} dice · {template.dice.reduce((sum, die) => sum + die.sides, 0)} faces
                  </span>
                </div>
                <div className="template-card__body">
                  <h2>{template.name}</h2>
                  <p className="template-card__tagline">{template.tagline}</p>
                  <div className="template-card__roles">
                    {template.dice.map((die, index) => (
                      <span key={`${die.name}-${index}`}>
                        <i style={{ background: colorMeta(die.color).hex }} aria-hidden="true" />
                        {die.name} <em>d{die.sides}</em>
                      </span>
                    ))}
                  </div>
                  <div className="template-card__goal">
                    <span>Challenge</span>
                    <p>{template.goal}</p>
                  </div>
                  <button
                    type="button"
                    className={`btn btn--full ${active ? 'btn--ghost' : 'btn--dark'}`}
                    onClick={() => onUseTemplate(template)}
                  >
                    {active ? (
                      <>
                        <Check size={18} aria-hidden="true" />
                        On the table · use again
                      </>
                    ) : (
                      <>
                        Use template
                        <ArrowRight size={18} aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
