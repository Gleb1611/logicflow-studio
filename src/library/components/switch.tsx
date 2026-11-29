/*
 * ============================================================================
 *  ЭЛЕМЕНТ: ПЕРЕКЛЮЧАТЕЛЬ (Switch)
 * ============================================================================
 *  Источник сигнала: фиксируемый тумблер логического уровня 0 / 1.
 *  Значение хранится в node.state.value — его переключает клик на холсте
 *  (обработчик onToggleSwitch в App.tsx). Сам элемент «вычисляет» выход
 *  тривиально: out = state.value.
 *
 *  Файл-образец: если добавляете новый источник сигнала — скопируйте
 *  структуру отсюда (метаданные → геометрия → логика → рендер → флаги).
 * ============================================================================
 */
import { ComponentDefinition } from '../types';

export const switchDef: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'SWITCH',
  name: 'Переключатель (Switch)',
  shortLabel: 'SW',
  category: 'inputs',
  description: 'Фиксируемый тумблер логического уровня 0 / 1',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Тумблер с двумя фиксированными положениями: 0 или 1. Щёлкните по нему',
      'на холсте — выход переключится. Это ручной вход схемы: переключателями',
      'задаются наборы сигналов, по которым строится таблица истинности.'
    ].join(' '),
    videos: [
      { title: 'Поиск: логические входы и уровни сигнала', url: 'https://www.youtube.com/results?search_query=%D0%BF%D0%B5%D1%80%D0%B5%D0%BA%D0%BB%D1%8E%D1%87%D0%B0%D1%82%D0%B5%D0%BB%D1%8C+%D0%B2%D1%85%D0%BE%D0%B4+%D1%86%D0%B8%D1%84%D1%80%D0%BE%D0%B2%D0%BE%D0%B9+%D1%81%D1%85%D0%B5%D0%BC%D1%8B' },
      { title: 'Поиск: цифровая схемотехника с нуля', url: 'https://www.youtube.com/results?search_query=%D1%86%D0%B8%D1%84%D1%80%D0%BE%D0%B2%D0%B0%D1%8F+%D1%81%D1%85%D0%B5%D0%BC%D0%BE%D1%82%D0%B5%D1%85%D0%BD%D0%B8%D0%BA%D0%B0+%D1%81+%D0%BD%D1%83%D0%BB%D1%8F' },
    ],
  },
  defaultProps: { label: 'A' },

  /* 2. ГЕОМЕТРИЯ: один выход справа посередине */
  getGeometry: () => ({
    width: 84,
    height: 48,
    pins: [{ id: 'out', label: 'OUT', direction: 'output', x: 84, y: 24 }],
  }),

  /* 3. ЛОГИКА: выход = текущее положение тумблера */
  evaluate: (_node, _inputs, state) => ({ out: Boolean(state.value) }),
  coldStartPins: (_node, state) => ({ out: Boolean(state.value) }),

  /* 6. ФЛАГИ: это вход схемы; при добавлении получает букву A, B, C... */
  isInputSource: true,
  autoLabel: 'input',
  inspector: ['label'],

  /* 4. РЕНДЕР: карточка с качающейся кнопкой-«рокером» */
  RenderBody: ({ node, onToggleSwitch }) => {
    const isOn = Boolean(node.state?.value);
    return (
      <div className={`node-card switch-card ${isOn ? 'is-high' : ''}`}>
        <span className="node-top-tag">{node.properties.label || 'SW'}</span>
        <button
          type="button"
          className={`rocker-btn ${isOn ? 'on' : 'off'}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSwitch(node.id);
          }}
          title="Нажмите для переключения 0 / 1"
        >
          <span className="rocker-thumb" />
          <span className="rocker-val">{isOn ? '1' : '0'}</span>
        </button>
      </div>
    );
  },
};
