/*
 * ============================================================================
 *  РЕДАКТОР ШАБЛОНОВ ПЕЧАТИ (TemplateEditorModal.tsx)
 * ============================================================================
 *  Пользователь сам рисует шаблон листа: рамки, линии, таблицу подписей,
 *  текст с полями и область, куда встанет схема. Сохраняется в localStorage
 *  (через onSave -> templateStore) и доступен в окне экспорта.
 * ============================================================================
 */
import React, { useState } from 'react';
import {
  Frame, LayoutTemplate, Minus, MousePointer2, Redo2, Save, Square, Type, Undo2, X,
} from 'lucide-react';
import { PAPER_FORMATS } from '../../export/print/paper';
import { Orientation, PaperFormat, PrintTemplate } from '../../export/print/types';
import { TemplateCanvas } from './TemplateCanvas';
import { TemplateInspector } from './TemplateInspector';
import { Tool, useTemplateEditor } from './useTemplateEditor';
import './print.css';

interface Props {
  initial: PrintTemplate;
  onSave: (template: PrintTemplate) => void;
  onClose: () => void;
}

const TOOLS: { id: Tool; label: string; icon: React.ReactNode; hint: string }[] = [
  { id: 'select', label: 'Выбор', icon: <MousePointer2 size={16} />, hint: 'Выбрать и двигать элементы' },
  { id: 'rect', label: 'Рамка', icon: <Square size={16} />, hint: 'Протяните мышью прямоугольник' },
  { id: 'line', label: 'Линия', icon: <Minus size={16} />, hint: 'Протяните мышью линию' },
  { id: 'text', label: 'Текст', icon: <Type size={16} />, hint: 'Протяните область или кликните — для текста и полей' },
  { id: 'scheme', label: 'Схема', icon: <Frame size={16} />, hint: 'Область, куда впишется чертёж схемы' },
];

export const TemplateEditorModal: React.FC<Props> = ({ initial, onSave, onClose }) => {
  const editor = useTemplateEditor(initial);
  const [snapStep, setSnapStep] = useState(1);
  const [zoom, setZoom] = useState(2.2);
  const [showGrid, setShowGrid] = useState(true);
  const [savedNote, setSavedNote] = useState(false);
  const { template } = editor;

  const hasScheme = template.elements.some((e) => e.kind === 'scheme');
  const activeHint = TOOLS.find((t) => t.id === editor.tool)?.hint ?? '';

  const handleSave = () => {
    const name = template.name.trim() || 'Мой шаблон';
    const toSave: PrintTemplate = { ...template, name, builtIn: false };
    onSave(toSave);
    editor.markSaved(toSave);
    setSavedNote(true);
    window.setTimeout(() => setSavedNote(false), 1800);
  };

  const handleClose = () => {
    if (editor.dirty && !window.confirm('Есть несохранённые изменения. Закрыть без сохранения?')) {
      return;
    }
    onClose();
  };

  return (
    <div className="modal-backdrop tpl-editor-backdrop" onKeyDown={(e) => e.stopPropagation()}>
      <div className="modal-window tpl-editor-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <LayoutTemplate size={18} className="accent-icon" />
            <h2>Редактор шаблона листа</h2>
          </div>
          <div className="tpl-header-controls">
            <input
              className="tpl-name-input"
              value={template.name}
              onChange={(e) => editor.setMeta({ name: e.target.value })}
              placeholder="Название шаблона"
              maxLength={80}
            />
            <select
              value={template.format}
              onChange={(e) => editor.setMeta({ format: e.target.value as PaperFormat })}
              title="Формат листа"
            >
              {PAPER_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
            <select
              value={template.orientation}
              onChange={(e) => editor.setMeta({ orientation: e.target.value as Orientation })}
              title="Ориентация"
            >
              <option value="landscape">Альбомная</option>
              <option value="portrait">Книжная</option>
            </select>
            <button type="button" className="btn-secondary" disabled={!editor.canUndo} onClick={editor.undo} title="Отменить (Ctrl+Z)">
              <Undo2 size={14} />
            </button>
            <button type="button" className="btn-secondary" disabled={!editor.canRedo} onClick={editor.redo} title="Повторить (Ctrl+Y)">
              <Redo2 size={14} />
            </button>
            <button type="button" className="btn-primary" onClick={handleSave}>
              <Save size={14} /> {savedNote ? 'Сохранено ✓' : 'Сохранить'}
            </button>
            <button type="button" className="modal-close-btn" onClick={handleClose} title="Закрыть">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="tpl-editor-body">
          <aside className="tpl-tools">
            {TOOLS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tpl-tool-btn ${editor.tool === t.id ? 'active' : ''}`}
                onClick={() => editor.setTool(t.id)}
                title={t.hint}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}

            <div className="tpl-tools-sep" />
            <label className="tpl-field">
              <span>Привязка</span>
              <select value={snapStep} onChange={(e) => setSnapStep(Number(e.target.value))}>
                <option value={0}>нет</option>
                <option value={0.5}>0,5 мм</option>
                <option value={1}>1 мм</option>
                <option value={5}>5 мм</option>
              </select>
            </label>
            <label className="tpl-check">
              <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} /> Сетка 5 мм
            </label>
            <label className="tpl-field">
              <span>Масштаб</span>
              <input type="range" min={1} max={5} step={0.1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
            </label>
          </aside>

          <section className="tpl-stage">
            <TemplateCanvas editor={editor} snapStep={snapStep} zoom={zoom} showGrid={showGrid} />
            <div className="tpl-statusbar">
              <span>{activeHint}</span>
              {!hasScheme && (
                <span className="tpl-warn">
                  Нет области схемы — чертёж будет вписан во весь лист с полями 10 мм
                </span>
              )}
              <span className="tpl-muted">Del — удалить · стрелки — сдвиг · Ctrl+D — дубликат</span>
            </div>
          </section>

          <TemplateInspector editor={editor} />
        </div>
      </div>
    </div>
  );
};
