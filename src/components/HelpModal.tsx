/*
 * ============================================================================
 *  СПРАВОЧНИК ПО ЭЛЕМЕНТАМ (HelpModal)
 * ============================================================================
 *  Требование научрука: «таблица истинности, справку, ссылки на ютуб
 *  по каждой теме, чтобы раскрывались элементы».
 *
 *  Слева — список элементов (группы по категориям, поиск). Справа —
 *  раскрытая карточка выбранного элемента: как работает (принцип),
 *  таблица истинности/переходов, видео по теме (YouTube). Всё
 *  содержимое берётся из САМИХ ФАЙЛОВ элементов (src/library/components)
 *  — добавили элемент в библиотеку → он появился и в справочнике.
 * ============================================================================
 */
import React, { useMemo, useState } from 'react';
import { BookOpen, Plus, Search, Youtube } from 'lucide-react';
import { ComponentType } from '../types/circuit';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  getDefinition,
  LIBRARY,
} from '../library';
import { getHelpTable } from '../library/helpUtils';

export interface HelpModalProps {
  /** С каким элементом открыть (например, из инспектора). */
  initialType?: ComponentType | string;
  /** Добавить элемент на холст прямо из справочника. */
  onAddComponent: (type: ComponentType) => void;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({
  initialType,
  onAddComponent,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>(
    (initialType as string) || LIBRARY[0].type as string
  );

  /* Поиск по всем элементам: имя, короткая метка, описание, принцип. */
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LIBRARY;
    return LIBRARY.filter((def) => {
      const hay = [
        def.name,
        def.shortLabel,
        def.description,
        ...(def.help?.principle ? [def.help.principle] : []),
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }, [query]);

  const byCategory = useMemo(() => {
    const grouped = new Map<string, typeof LIBRARY>();
    for (const def of filtered) {
      const list = grouped.get(def.category) ?? [];
      list.push(def);
      grouped.set(def.category, list);
    }
    return grouped;
  }, [filtered]);

  const selected = getDefinition(selectedType);
  const table = selected ? getHelpTable(selected) : null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-window modal-xl help-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title-row">
            <BookOpen size={18} className="accent-icon" />
            <h2>Справочник по элементам</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body help-body">
          {/* Левая колонка: поиск + список */}
          <div className="help-list-pane">
            <div className="palette-search-box">
              <Search size={15} className="search-icon" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск элемента или темы..."
                autoFocus
              />
            </div>
            <div className="help-list-scroll">
              {CATEGORY_ORDER.map((cat) => {
                const items = byCategory.get(cat);
                if (!items?.length) return null;
                return (
                  <div key={cat} className="help-category">
                    <div className="help-category-title">
                      {CATEGORY_LABELS[cat]}
                    </div>
                    {items.map((def) => (
                      <button
                        key={def.type as string}
                        type="button"
                        className={`help-item ${
                          (def.type as string) === selectedType ? 'active' : ''
                        }`}
                        onClick={() => setSelectedType(def.type as string)}
                      >
                        <span className={`palette-badge cat-${def.category}`}>
                          {def.shortLabel}
                        </span>
                        <span>{def.name}</span>
                      </button>
                    ))}
                  </div>
                );
              })}
              {filtered.length === 0 && (
                <div className="empty-ic-note">Ничего не найдено</div>
              )}
            </div>
          </div>

          {/* Правая колонка: карточка элемента */}
          <div className="help-detail-pane">
            {selected ? (
              <>
                <div className="help-detail-head">
                  <div>
                    <h3>{selected.name}</h3>
                    <p className="node-desc">{selected.description}</p>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => onAddComponent(selected.type)}
                    title="Поставить этот элемент на холст"
                  >
                    <Plus size={14} /> На холст
                  </button>
                </div>

                {selected.help && (
                  <>
                    <div className="help-section-title">Как работает</div>
                    <p className="help-principle">{selected.help.principle}</p>

                    {table && (
                      <>
                        <div className="help-section-title">
                          Таблица{' '}
                          {table.generated
                            ? 'истинности'
                            : 'переходов'}
                        </div>
                        <div className="help-table-wrap">
                          <table className="help-table">
                            <thead>
                              <tr>
                                {table.columns.map((c) => (
                                  <th key={c}>{c}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {table.rows.map((row, i) => (
                                <tr key={i}>
                                  {row.map((v, j) => (
                                    <td key={j}>{v}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        {table.generated && (
                          <p className="help-generated-note">
                            Таблица сгенерирована автоматически из логики
                            этого элемента (той же, что работает в
                            симуляторе) — при 2 входах.
                          </p>
                        )}
                      </>
                    )}

                    <div className="help-section-title">Видео по теме</div>
                    <div className="help-videos">
                      {selected.help.videos.map((v) => (
                        <a
                          key={v.url}
                          href={v.url}
                          target="_blank"
                          rel="noreferrer"
                          className="help-video-link"
                        >
                          <Youtube size={16} />
                          <span>{v.title}</span>
                        </a>
                      ))}
                    </div>
                    <p className="help-generated-note">
                      Ссылки ведут на поиск YouTube по теме: отдельные видео
                      со временем удаляются, а поиск всегда находит
                      актуальные материалы.
                    </p>
                  </>
                )}
                {!selected.help && (
                  <p className="node-desc">
                    Справка для этого элемента пока не заполнена.
                  </p>
                )}
              </>
            ) : (
              <p className="node-desc">Выберите элемент слева</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
