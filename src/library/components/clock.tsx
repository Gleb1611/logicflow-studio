/*
 * ============================================================================
 *  ЭЛЕМЕНТ: ГЕНЕРАТОР ТАКТОВЫХ ИМПУЛЬСОВ (Clock)
 * ============================================================================
 *  Источник прямоугольных импульсов заданной частоты (Гц).
 *  Планировщик в App.tsx каждые 40 мс смотрит на все элементы с флагом
 *  tickable и переключает их состояние по полупериоду. Ручной пошаговый
 *  режим (кнопка «Шаг») делает то же самое один раз: фронт 1, затем спад 0.
 * ============================================================================
 */
import { ComponentDefinition } from '../types';

export const clockDef: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'CLOCK',
  name: 'Генератор тактов (Clock)',
  shortLabel: 'CLK',
  category: 'inputs',
  description: 'Прямоугольные тактовые импульсы заданной частоты',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Генератор прямоугольных импульсов (меандр) заданной частоты.',
      'Частота (0.5–10 Гц) выбирается в инспекторе справа; кнопка «Шаг» на панели',
      'делает один импульс вручную. Именно по фронтам CLK срабатывают триггеры.'
    ].join(' '),
    videos: [
      { title: 'Поиск: тактовый генератор и меандр', url: 'https://www.youtube.com/results?search_query=%D1%82%D0%B0%D0%BA%D1%82%D0%BE%D0%B2%D1%8B%D0%B9+%D0%B3%D0%B5%D0%BD%D0%B5%D1%80%D0%B0%D1%82%D0%BE%D1%80+%D0%BF%D1%80%D1%8F%D0%BC%D0%BE%D1%83%D0%B3%D0%BE%D0%BB%D1%8C%D0%BD%D1%8B%D0%B5+%D0%B8%D0%BC%D0%BF%D1%83%D0%BB%D1%8C%D1%81%D1%8B' },
      { title: 'Поиск: тактовые импульсы и триггеры', url: 'https://www.youtube.com/results?search_query=%D1%82%D0%B0%D0%BA%D1%82%D0%BE%D0%B2%D0%B0%D1%8F+%D1%87%D0%B0%D1%81%D1%82%D0%BE%D1%82%D0%B0+%D1%82%D1%80%D0%B8%D0%B3%D0%B3%D0%B5%D1%80%D1%8B' },
    ],
  },
  defaultProps: { label: 'CLK', frequencyHz: 1 },

  /* 2. ГЕОМЕТРИЯ: один выход справа посередине */
  getGeometry: () => ({
    width: 88,
    height: 48,
    pins: [{ id: 'out', label: 'CLK', direction: 'output', x: 88, y: 24 }],
  }),

  /* 3. ЛОГИКА: выход = текущая фаза (0 или 1) */
  evaluate: (_node, _inputs, state) => ({ out: Boolean(state.value) }),
  coldStartPins: (_node, state) => ({ out: Boolean(state.value) }),

  /* 6. ФЛАГИ: последовательностный (в таблице истинности не участвует),
   *  тикает сам — планировщик App переключает его состояние */
  sequential: true,
  tickable: true,
  inspector: ['label', 'frequency'],

  /* 4. РЕНДЕР: осциллограмма-меандр, подкрашенная текущей фазой */
  RenderBody: ({ node }) => {
    const high = Boolean(node.state?.value);
    const hz = node.properties.frequencyHz ?? 1;
    return (
      <div className={`node-card clock-card ${high ? 'is-high' : ''}`}>
        <span className="node-top-tag">{node.properties.label || 'CLK'}</span>
        <svg width="36" height="20" viewBox="0 0 36 20">
          <polyline
            points="2,15 8,15 8,5 18,5 18,15 28,15 28,5 34,5"
            fill="none"
            stroke={high ? '#38bdf8' : '#64748b'}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="clock-hz">{hz} Гц</span>
      </div>
    );
  },
};
