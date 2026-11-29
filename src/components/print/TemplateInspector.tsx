/*
 * ============================================================================
 *  ИНСПЕКТОР ЭЛЕМЕНТА ШАБЛОНА (TemplateInspector.tsx)
 * ============================================================================
 *  Точные значения в мм для выделенного элемента + вставка полей {{...}}.
 * ============================================================================
 */
import React from 'react';
import { AlignCenter, AlignLeft, AlignRight, Copy, Trash2 } from 'lucide-react';
import { FIELD_DEFS } from '../../export/print/paper';
import { TemplateElement } from '../../export/print/types';
import { TemplateEditorApi } from './useTemplateEditor';

const KIND_TITLE: Record<TemplateElement['kind'], string> = {
  rect: 'Прямоугольник',
  line: 'Линия',
  text: 'Текст',
  scheme: 'Область схемы',
};

const NumField: React.FC<{
  label: string;
  value: number;
  step?: number;
  min?: number;
  onChange: (v: number) => void;
}> = ({ label, value, step = 0.5, min, onChange }) => (
  <label className="tpl-field">
    <span>{label}</span>
    <input
      type="number"
      value={Math.round(value * 100) / 100}
      step={step}
      min={min}
      onChange={(e) => {
        const v = parseFloat(e.target.value);
        if (Number.isFinite(v)) onChange(v);
      }}
    />
  </label>
);

export const TemplateInspector: React.FC<{ editor: TemplateEditorApi }> = ({ editor }) => {
  const el = editor.selected;

  if (!el) {
    return (
      <div className="tpl-inspector">
        <h4>Свойства</h4>
        <p className="tpl-muted">
          Выберите элемент на листе. Чтобы нарисовать новый, возьмите инструмент слева и протяните
          мышью по листу.
        </p>
        <p className="tpl-muted">
          В тексте можно использовать поля — они подставятся при экспорте:
        </p>
        <ul className="tpl-token-list">
          {FIELD_DEFS.map((f) => (
            <li key={f.key}>
              <code>{`{{${f.key}}}`}</code> — {f.label}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const patch = editor.patchSelected;

  return (
    <div className="tpl-inspector">
      <h4>{KIND_TITLE[el.kind]}</h4>

      {el.kind === 'text' && (
        <>
          <label className="tpl-field tpl-field-wide">
            <span>Текст</span>
            <textarea
              rows={3}
              value={el.text}
              onChange={(e) => patch({ text: e.target.value })}
            />
          </label>
          <label className="tpl-field tpl-field-wide">
            <span>Вставить поле</span>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) patch({ text: `${el.text}{{${e.target.value}}}` });
              }}
            >
              <option value="">— выбрать —</option>
              {FIELD_DEFS.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label} ({`{{${f.key}}}`})
                </option>
              ))}
            </select>
          </label>
          <div className="tpl-grid-2">
            <NumField label="Шрифт, мм" value={el.fontMm} step={0.1} min={1} onChange={(v) => patch({ fontMm: Math.max(1, v) })} />
            <div className="tpl-field">
              <span>Начертание</span>
              <div className="tpl-seg">
                <button type="button" className={el.bold ? 'on' : ''} onClick={() => patch({ bold: !el.bold })}><b>Ж</b></button>
                <button type="button" className={el.italic ? 'on' : ''} onClick={() => patch({ italic: !el.italic })}><i>К</i></button>
              </div>
            </div>
          </div>
          <div className="tpl-field tpl-field-wide">
            <span>Выравнивание</span>
            <div className="tpl-seg">
              <button type="button" className={el.align === 'left' ? 'on' : ''} onClick={() => patch({ align: 'left' })}><AlignLeft size={14} /></button>
              <button type="button" className={el.align === 'center' ? 'on' : ''} onClick={() => patch({ align: 'center' })}><AlignCenter size={14} /></button>
              <button type="button" className={el.align === 'right' ? 'on' : ''} onClick={() => patch({ align: 'right' })}><AlignRight size={14} /></button>
            </div>
          </div>
        </>
      )}

      <div className="tpl-grid-2">
        <NumField label="X, мм" value={el.x} onChange={(v) => patch({ x: v })} />
        <NumField label="Y, мм" value={el.y} onChange={(v) => patch({ y: v })} />
        {el.kind === 'line' ? (
          <>
            <NumField label="X2, мм" value={el.x2} onChange={(v) => patch({ x2: v })} />
            <NumField label="Y2, мм" value={el.y2} onChange={(v) => patch({ y2: v })} />
          </>
        ) : (
          <>
            <NumField label="Ширина, мм" value={el.w} min={1} onChange={(v) => patch({ w: Math.max(1, v) })} />
            <NumField label="Высота, мм" value={el.h} min={1} onChange={(v) => patch({ h: Math.max(1, v) })} />
          </>
        )}
      </div>

      {(el.kind === 'rect' || el.kind === 'line') && (
        <NumField
          label="Толщина линии, мм"
          value={el.strokeMm}
          step={0.05}
          min={0.05}
          onChange={(v) => patch({ strokeMm: Math.min(3, Math.max(0.05, v)) })}
        />
      )}

      {el.kind === 'rect' && (
        <div className="tpl-field tpl-field-wide">
          <span>Заливка</span>
          <div className="tpl-fill-row">
            <label>
              <input
                type="checkbox"
                checked={el.fill !== 'none'}
                onChange={(e) => patch({ fill: e.target.checked ? '#e5e7eb' : 'none' })}
              />{' '}
              залить
            </label>
            {el.fill !== 'none' && (
              <input type="color" value={el.fill} onChange={(e) => patch({ fill: e.target.value })} />
            )}
          </div>
        </div>
      )}

      {el.kind === 'scheme' && (
        <p className="tpl-muted">
          Сюда при экспорте вписывается чертёж схемы (по центру, с сохранением пропорций). Область
          на листе только одна.
        </p>
      )}

      <div className="tpl-actions-row">
        {el.kind !== 'scheme' && (
          <button type="button" className="btn-secondary" onClick={editor.duplicateSelected}>
            <Copy size={14} /> Дубликат
          </button>
        )}
        <button type="button" className="btn-secondary" onClick={() => editor.reorderSelected('front')}>
          Наверх
        </button>
        <button type="button" className="btn-secondary" onClick={() => editor.reorderSelected('back')}>
          Вниз
        </button>
        <button type="button" className="btn-danger" onClick={editor.removeSelected}>
          <Trash2 size={14} /> Удалить
        </button>
      </div>
    </div>
  );
};
