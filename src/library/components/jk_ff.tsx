/*
 * ============================================================================
 *  ЭЛЕМЕНТ: JK-ТРИГГЕР (фронтовый, универсальный)
 * ============================================================================
 *  Универсальный триггер: как SR, но без запрещённого состояния —
 *  комбинация J = K = 1 на фронте CLK ПЕРЕКЛЮЧАЕТ триггер
 *  в противоположное состояние (счётный режим). Именно поэтому JK-триггеры
 *  используют в счётчиках (см. пресет «4-битный счётчик»).
 * ============================================================================
 */
import { ComponentDefinition } from '../types';
import { FlipFlopCard, flipFlopColdStartPins } from '../shared';

export const jkFfDef: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'JK_FF',
  name: 'JK-триггер',
  shortLabel: 'JK-FF',
  category: 'memory',
  description: 'Универсальный триггер по переднему фронту CLK (при J=1, K=1 — счётный режим)',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'JK-триггер — универсальный: работает как SR, но запрещённого',
      'состояния нет. При J = K = 1 по фронту CLK триггер переключается',
      'в противоположное состояние (счётный режим) — именно поэтому',
      'JK используют в счётчиках (см. пресет «4-битный счётчик»).'
    ].join(' '),
    table: {
      columns: ['CLK', 'J', 'K', 'RST', 'Q(n+1)'],
      rows: [
        ['↑', '0', '0', '0', 'Q(n) — хранение'],
        ['↑', '1', '0', '0', '1'],
        ['↑', '0', '1', '0', '0'],
        ['↑', '1', '1', '0', '¬Q(n) — переключение'],
        ['×', '×', '×', '1', '0 — сброс'],
      ],
    },
    videos: [
      { title: 'Поиск: JK-триггер', url: 'https://www.youtube.com/results?search_query=JK-%D1%82%D1%80%D0%B8%D0%B3%D0%B3%D0%B5%D1%80+%D1%81%D1%87%D0%B5%D1%82%D0%BD%D1%8B%D0%B9+%D1%80%D0%B5%D0%B6%D0%B8%D0%BC' },
      { title: 'Поиск: счётчики на триггерах', url: 'https://www.youtube.com/results?search_query=%D1%81%D1%87%D1%91%D1%82%D1%87%D0%B8%D0%BA+%D0%BD%D0%B0+%D1%82%D1%80%D0%B8%D0%B3%D0%B3%D0%B5%D1%80%D0%B0%D1%85' },
    ],
  },

  /* 2. ГЕОМЕТРИЯ: входы J, CLK, K, RST слева; выходы Q и Q̄ справа */
  getGeometry: () => ({
    width: 96,
    height: 96,
    pins: [
      { id: 'j', label: 'J', direction: 'input', x: 0, y: 16 },
      { id: 'clk', label: 'CLK', direction: 'input', x: 0, y: 38, isClock: true },
      { id: 'k', label: 'K', direction: 'input', x: 0, y: 60 },
      { id: 'rst', label: 'RST', direction: 'input', x: 0, y: 82 },
      { id: 'q', label: 'Q', direction: 'output', x: 96, y: 28 },
      { id: 'nq', label: 'Q̄', direction: 'output', x: 96, y: 68, inverted: true },
    ],
  }),

  /* 3. ЛОГИКА — таблица переходов JK-триггера */
  evaluate: (_node, inputs, state, ctx) => {
    const j = Boolean(inputs.j);
    const clk = Boolean(inputs.clk);
    const k = Boolean(inputs.k);
    const rst = Boolean(inputs.rst);
    let q = Boolean(state.value);
    const prevClk = Boolean(state.prevClk);

    if (rst) {
      // асинхронный сброс
      q = false;
    } else if (!ctx.isColdStart && !prevClk && clk) {
      // передний фронт CLK 0 → 1
      if (j && k) {
        q = !q; // счётный режим: переключить
      } else if (j) {
        q = true;
      } else if (k) {
        q = false;
      }
      // J = K = 0 — хранение
    }

    state.value = q;
    state.prevClk = clk;
    return {
      q,
      nq: !q,
    };
  },

  coldStartPins: flipFlopColdStartPins,

  /* 6. ФЛАГИ: последовательностный элемент с памятью */
  sequential: true,
  inspector: ['label'],

  /* 4. РЕНДЕР: общий корпус триггера */
  RenderBody: ({ pinValues, pins }) => (
    <FlipFlopCard
      title="JK-FF"
      qVal={Boolean(pinValues.q)}
      invalid={false}
      pins={pins}
    />
  ),
};
