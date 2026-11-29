import React, { useMemo, useState } from 'react';
import { Cpu, Plus, Search, Trash2 } from 'lucide-react';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  CatalogItemMeta,
  COMPONENT_CATALOG,
} from '../engine/catalog';
import { ComponentCategory, ComponentType, ICDefinition } from '../types/circuit';

export interface PaletteSidebarProps {
  customICs: ICDefinition[];
  onAddComponent: (type: ComponentType, icId?: string) => void;
  onOpenCreateIC: () => void;
  onDeleteCustomIC: (icId: string) => void;
  onLoadICIntoEditor: (ic: ICDefinition) => void;
}

export const PaletteSidebar: React.FC<PaletteSidebarProps> = ({
  customICs,
  onAddComponent,
  onOpenCreateIC,
  onDeleteCustomIC,
  onLoadICIntoEditor,
}) => {
  const [query, setQuery] = useState('');

  const filteredByCategory = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Заготовка секций по ВСЕМ категориям (порядок — из библиотеки,
    // поэтому новая категория попадает в палитру автоматически).
    const grouped = {} as Record<ComponentCategory, CatalogItemMeta[]>;
    for (const cat of CATEGORY_ORDER) grouped[cat] = [];

    for (const item of COMPONENT_CATALOG) {
      if (
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.shortLabel.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      ) {
        grouped[item.category].push(item);
      }
    }
    return grouped;
  }, [query]);

  const filteredICs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customICs;
    return customICs.filter(
      (ic) =>
        ic.name.toLowerCase().includes(q) ||
        ic.shortName.toLowerCase().includes(q)
    );
  }, [customICs, query]);

  const handleDragStart = (
    e: React.DragEvent,
    type: ComponentType,
    icId?: string
  ) => {
    e.dataTransfer.setData(
      'application/logicflow-item',
      JSON.stringify({ type, icId })
    );
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <aside className="palette-sidebar">
      <div className="palette-search-box">
        <Search size={15} className="search-icon" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск элемента (AND, JK, LED)..."
        />
      </div>

      <div className="palette-scroll">
        {CATEGORY_ORDER.map((category) => {
          if (category === 'custom') {
            return (
              <div key="custom" className="palette-section">
                <div className="palette-section-header">
                  <span>{CATEGORY_LABELS.custom}</span>
                  <button
                    type="button"
                    className="mini-action-btn"
                    onClick={onOpenCreateIC}
                    title="Упаковать текущую схему в микросхему"
                  >
                    <Plus size={13} /> Создать
                  </button>
                </div>

                {filteredICs.length === 0 ? (
                  <div className="empty-ic-note">
                    Соберите схему со входами Switch и выходами LED и нажмите
                    «Создать».
                  </div>
                ) : (
                  <div className="palette-ic-list">
                    {filteredICs.map((ic) => {
                      const isBuiltin = ic.id.startsWith('ic_builtin_');
                      return (
                        <div
                          key={ic.id}
                          className="palette-ic-card"
                          draggable
                          onDragStart={(e) =>
                            handleDragStart(e, 'CUSTOM_IC', ic.id)
                          }
                          onClick={() => onAddComponent('CUSTOM_IC', ic.id)}
                          title={`${ic.name}\nВходы: ${ic.inputs
                            .map((i) => i.label)
                            .join(', ')}\nВыходы: ${ic.outputs
                            .map((o) => o.label)
                            .join(', ')}`}
                        >
                          <span
                            className="ic-color-pill"
                            style={{ background: ic.color }}
                          >
                            <Cpu size={13} />
                            {ic.shortName}
                          </span>
                          <div className="ic-meta">
                            <div className="ic-title">{ic.name}</div>
                            <div className="ic-pins-count">
                              {ic.inputs.length} вх · {ic.outputs.length} вых
                            </div>
                          </div>
                          <div
                            className="ic-card-actions"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              className="ic-open-btn"
                              onClick={() => onLoadICIntoEditor(ic)}
                              title="Открыть внутреннюю схему ИС на холсте"
                            >
                              Схема
                            </button>
                            {!isBuiltin && (
                              <button
                                type="button"
                                className="ic-del-btn"
                                onClick={() => onDeleteCustomIC(ic.id)}
                                title="Удалить микросхему из библиотеки"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          const items = filteredByCategory[category];
          if (items.length === 0) return null;

          return (
            <div key={category} className="palette-section">
              <div className="palette-section-header">
                <span>{CATEGORY_LABELS[category]}</span>
              </div>
              <div className="palette-grid">
                {items.map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    className="palette-item"
                    draggable
                    onDragStart={(e) => handleDragStart(e, item.type)}
                    onClick={() => onAddComponent(item.type)}
                    title={item.description}
                  >
                    <span className={`palette-badge cat-${item.category}`}>
                      {item.shortLabel}
                    </span>
                    <span className="palette-name">{item.name}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
