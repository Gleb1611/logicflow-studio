/*
 * ============================================================================
 *  ЭЛЕМЕНТ: SR-ТРИГГЕР (тактируемый уровнем)
 * ============================================================================
 *  Простейший элемент памяти: пара S (установка) и R (сброс).
 *  Когда CLK = 1: S=1 → Q=1; R=1 → Q=0; S=R=1 — ЗАПРЕЩЁННОЕ состояние
 *  (Invalid), в котором Q̄ приравнен к 0, а на корпусе горит бейдж ERR.
 *  Когда CLK = 0 — состояние хранится (Q не меняется).
 * ============================================================================
 */
import { ComponentDefinition } from '../types';
import { FlipFlopCard, flipFlopColdStartPins } from '../shared';

export const srFfDef: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'SR_FF',
  name: 'RS-триггер (тактируемый)',
  shortLabel: 'SR-FF',
  category: 'memory',
  description: 'Установка S и сброс R при активном высоком уровне CLK',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'RS-триггер — простейшая ячейка памяти. Пока CLK = 1:',
      'S = 1 устанавливает Q = 1, R = 1 сбрасывает Q = 0,',
      'S = R = 0 — хранение. Комбинация S = R = 1 запрещена',
      '(на корпусе загорается бейдж ERR, Q̄ принудительно в 0).'
    ].join(' '),
    table: {
      columns: ['CLK', 'S', 'R', 'Q(n+1)'],
      rows: [
        ['0', '×', '×', 'Q(n) — хранение'],
        ['1', '0', '0', 'Q(n) — хранение'],
        ['1', '0', '1', '0'],
        ['1', '1', '0', '1'],
        ['1', '1', '1', 'запрещено (ERR)'],
      ],
    },
    videos: [
      { title: 'Поиск: RS-триггер', url: 'https://www.youtube.com/results?search_query=RS-%D1%82%D1%80%D0%B8%D0%B3%D0%B3%D0%B5%D1%80+%D0%BF%D1%80%D0%B8%D0%BD%D1%86%D0%B8%D0%BF+%D1%80%D0%B0%D0%B1%D0%BE%D1%82%D1%8B' },
      { title: 'Поиск: триггеры — лекции', url: 'https://www.youtube.com/results?search_query=%D1%82%D1%80%D0%B8%D0%B3%D0%B3%D0%B5%D1%80%D1%8B+%D1%86%D0%B8%D1%84%D1%80%D0%BE%D0%B2%D0%B0%D1%8F+%D1%81%D1%85%D0%B5%D0%BC%D0%BE%D1%82%D0%B5%D1%85%D0%BD%D0%B8%D0%BA%D0%B0' },
    ],
  },

  /* 2. ГЕОМЕТРИЯ: входы S, CLK, R слева; выходы Q и Q̄ справа */
  getGeometry: () => ({
    width: 96,
    height: 84,
    pins: [
      { id: 's', label: 'S', direction: 'input', x: 0, y: 18 },
      { id: 'clk', label: 'CLK', direction: 'input', x: 0, y: 42, isClock: true },
      { id: 'r', label: 'R', direction: 'input', x: 0, y: 66 },
      { id: 'q', label: 'Q', direction: 'output', x: 96, y: 24 },
      { id: 'nq', label: 'Q̄', direction: 'output', x: 96, y: 60, inverted: true },
    ],
  }),

  /* 3. ЛОГИКА — таблица переходов SR-триггера (тактируемого уровнем) */
  evaluate: (_node, inputs, state) => {
    const s = Boolean(inputs.s);
    const clk = Boolean(inputs.clk);
    const r = Boolean(inputs.r);
    let q = Boolean(state.value);
    let invalid = Boolean(state.invalid);

    if (clk) {
      if (s && r) {
        // запрещённая комбинация S = R = 1
        q = false;
        invalid = true;
      } else if (s) {
        q = true;
        invalid = false;
      } else if (r) {
        q = false;
        invalid = false;
      }
      // S = R = 0 при активном CLK — хранение предыдущего значения
    }

    state.value = q;
    state.invalid = invalid;
    return {
      q,
      nq: invalid ? false : !q,
    };
  },

  /* при расчёте «с нуля» показываем сохранённое состояние Q */
  coldStartPins: flipFlopColdStartPins,

  /* 6. ФЛАГИ: последовательностный элемент с памятью */
  sequential: true,
  inspector: ['label'],

  /* 4. РЕНДЕР: общий корпус триггера */
  RenderBody: ({ node, pinValues, pins }) => (
    <FlipFlopCard
      title="SR-FF"
      qVal={Boolean(pinValues.q)}
      invalid={Boolean(node.state?.invalid)}
      pins={pins}
    />
  ),
};
