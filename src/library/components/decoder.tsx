/*
 * ============================================================================
 *  ЭЛЕМЕНТ: ДЕШИФРАТОР 2→4 (Decoder)
 * ============================================================================
 *  «Дешифратор» — противоположность шифратору: двоичный код на входах
 *  превращает в один активный выход (из четырёх):
 *    Q0 = ¬A1 · ¬A0     (код 00)
 *    Q1 = ¬A1 ·  A0     (код 01)
 *    Q2 =  A1 · ¬A0     (код 10)
 *    Q3 =  A1 ·  A0     (код 11)
 *  A1 — старший разряд, A0 — младший. Внутри — два инвертора НЕ
 *  и четыре двухвходовых вентиля И (СДНФ каждого выхода).
 *
 *  Внутренняя схема описана в library/internalSchemes.ts — её открывает
 *  кнопка «Показать внутреннюю схему» в инспекторе.
 * ============================================================================
 */
import { ComponentDefinition } from '../types';

export const decoderDef: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'DECODER',
  name: 'Дешифратор 2→4 (Decoder)',
  shortLabel: 'DC',
  category: 'arithmetic',
  description:
    'Двоичный код A1 A0 превращает в один активный выход Q0–Q3 (два НЕ и четыре И)',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Дешифратор — противоположность шифратору: двоичный код на входах A1 (старший)',
      'и A0 (младший) превращается в единицу ровно на одном из выходов Q0–Q3.',
      'Внутри — два инвертора НЕ и четыре вентиля И, каждый срабатывает на свой код.',
      'Кнопка «Показать внутреннюю схему» раскрывает его на базовые вентили.'
    ].join(' '),
    table: {
      columns: ['A1', 'A0', 'Q0', 'Q1', 'Q2', 'Q3'],
      rows: [
        ['0', '0', '1', '0', '0', '0'],
        ['0', '1', '0', '1', '0', '0'],
        ['1', '0', '0', '0', '1', '0'],
        ['1', '1', '0', '0', '0', '1'],
      ],
    },
    videos: [
      { title: 'Поиск: дешифратор', url: 'https://www.youtube.com/results?search_query=%D0%B4%D0%B5%D1%88%D0%B8%D1%84%D1%80%D0%B0%D1%82%D0%BE%D1%80+%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B0%D1%8F+%D1%81%D1%85%D0%B5%D0%BC%D0%B0' },
      { title: 'Поиск: шифраторы и дешифраторы', url: 'https://www.youtube.com/results?search_query=%D1%88%D0%B8%D1%84%D1%80%D0%B0%D1%82%D0%BE%D1%80%D1%8B+%D0%B8+%D0%B4%D0%B5%D1%88%D0%B8%D1%84%D1%80%D0%B0%D1%82%D0%BE%D1%80%D1%8B+%D0%BD%D0%B0+%D0%B2%D0%B5%D0%BD%D1%82%D0%B8%D0%BB%D1%8F%D1%85' },
    ],
  },

  /* 2. ГЕОМЕТРИЯ: A1, A0 слева; Q0–Q3 справа */
  getGeometry: () => ({
    width: 96,
    height: 124,
    pins: [
      { id: 'a1', label: 'A1', direction: 'input', x: 0, y: 38 },
      { id: 'a0', label: 'A0', direction: 'input', x: 0, y: 86 },
      { id: 'q0', label: 'Q0', direction: 'output', x: 96, y: 26 },
      { id: 'q1', label: 'Q1', direction: 'output', x: 96, y: 50 },
      { id: 'q2', label: 'Q2', direction: 'output', x: 96, y: 74 },
      { id: 'q3', label: 'Q3', direction: 'output', x: 96, y: 98 },
    ],
  }),

  /* 3. ЛОГИКА — номер активного выхода = A1·2 + A0, единица только на нём */
  evaluate: (_node, inputs) => {
    const a1 = Boolean(inputs.a1);
    const a0 = Boolean(inputs.a0);
    const activeIndex = (a1 ? 2 : 0) + (a0 ? 1 : 0);
    return {
      q0: activeIndex === 0,
      q1: activeIndex === 1,
      q2: activeIndex === 2,
      q3: activeIndex === 3,
    };
  },

  /* 6. ФЛАГИ: Q0–Q3 — наблюдаемые выходы (колонки таблицы истинности) */
  observedPins: ['q0', 'q1', 'q2', 'q3'],
  observedLabelFrom: 'pin',
  inspector: ['label'],


  /* 4. РЕНДЕР: корпус в стиле триггера, бейдж показывает активный выход */
  RenderBody: ({ pinValues, pins }) => {
    const active = ['q0', 'q1', 'q2', 'q3'].find((p) => pinValues[p]);
    return (
      <div className={`node-card ff-card adder-card ${active ? 'is-high' : ''}`}>
        <div className="ff-header">
          <span>DC</span>
          <span className={`ff-badge ${active ? 'on' : ''}`}>
            {active ? active.toUpperCase() : '—'}
          </span>
        </div>
        {pins.map((p) => (
          <span
            key={p.id}
            className={`internal-pin-lbl ${p.direction}`}
            style={{
              top: p.y - 7,
              left: p.direction === 'input' ? 9 : undefined,
              right: p.direction === 'output' ? 9 : undefined,
            }}
          >
            {p.label}
          </span>
        ))}
      </div>
    );
  },
};
