import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Cpu, X } from 'lucide-react';
import { buildICDefinition, validateICCandidate } from '../engine/icBuilder';
import { CircuitGraph, ICDefinition } from '../types/circuit';

export interface CreateICModalProps {
  graph: CircuitGraph;
  selectedNodeIds: Set<string>;
  onClose: () => void;
  onCreated: (ic: ICDefinition) => void;
}

const IC_COLORS = [
  '#0284c7',
  '#7c3aed',
  '#059669',
  '#d97706',
  '#e11d48',
  '#4f46e5',
];

export const CreateICModal: React.FC<CreateICModalProps> = ({
  graph,
  selectedNodeIds,
  onClose,
  onCreated,
}) => {
  const hasSelection = selectedNodeIds.size >= 2;
  const [scope, setScope] = useState<'all' | 'selection'>(
    hasSelection ? 'selection' : 'all'
  );
  const [name, setName] = useState('Моя микросхема');
  const [shortName, setShortName] = useState('MY-IC');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(IC_COLORS[0]);

  const validation = useMemo(
    () =>
      validateICCandidate(
        graph,
        scope === 'selection' ? selectedNodeIds : undefined
      ),
    [graph, scope, selectedNodeIds]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.ok) return;
    const def = buildICDefinition({
      name,
      shortName,
      description,
      color,
      graph,
      selectedNodeIds: scope === 'selection' ? selectedNodeIds : undefined,
    });
    onCreated(def);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window modal-md" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <Cpu size={18} className="accent-icon" />
            <h2>Упаковка схемы в собственную микросхему (IC)</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form className="modal-body ic-form" onSubmit={handleSubmit}>
          {hasSelection && (
            <div className="prop-group">
              <label>Область упаковки</label>
              <div className="segmented-row">
                <button
                  type="button"
                  className={scope === 'selection' ? 'active' : ''}
                  onClick={() => setScope('selection')}
                >
                  Выделенные узлы ({selectedNodeIds.size})
                </button>
                <button
                  type="button"
                  className={scope === 'all' ? 'active' : ''}
                  onClick={() => setScope('all')}
                >
                  Вся текущая схема ({graph.nodes.length})
                </button>
              </div>
            </div>
          )}

          {!validation.ok ? (
            <div className="error-callout">
              <AlertCircle size={16} />
              <span>{validation.error}</span>
            </div>
          ) : (
            <div className="ok-callout">
              <CheckCircle2 size={16} />
              <div>
                <strong>Интерфейс микросхемы определён автоматически:</strong>
                <div className="pins-preview-line">
                  Входы ({validation.inputNodes.length}):{' '}
                  {validation.inputNodes
                    .map((n, i) => n.properties.label || `IN${i + 1}`)
                    .join(', ')}
                </div>
                <div className="pins-preview-line">
                  Выходы ({validation.outputNodes.length}):{' '}
                  {validation.outputNodes
                    .map((n, i) => n.properties.label || `OUT${i + 1}`)
                    .join(', ')}
                </div>
              </div>
            </div>
          )}

          <div className="form-two-col">
            <div className="prop-group">
              <label>Полное название микросхемы</label>
              <input
                type="text"
                required
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Напр. Дешифратор 2-в-4"
              />
            </div>

            <div className="prop-group">
              <label>Маркировка на корпусе</label>
              <input
                type="text"
                required
                maxLength={8}
                value={shortName}
                onChange={(e) => setShortName(e.target.value.toUpperCase())}
                placeholder="DEC24"
              />
            </div>
          </div>

          <div className="prop-group">
            <label>Краткое описание назначения</label>
            <input
              type="text"
              maxLength={120}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Описание логики работы для библиотеки компонентов..."
            />
          </div>

          <div className="prop-group">
            <label>Цвет маркировки корпуса</label>
            <div className="color-swatch-row">
              {IC_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={`swatch-btn ${color === hex ? 'active' : ''}`}
                  style={{ background: hex }}
                  onClick={() => setColor(hex)}
                />
              ))}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Отмена
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={!validation.ok}
            >
              <Cpu size={15} /> Сохранить в библиотеку IC
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
