/*
 * ============================================================================
 *  ЭЛЕМЕНТ: D-ТРИГГЕР (фронтовый)
 * ============================================================================
 *  Однобитная ячейка памяти: записывает уровень со входа D в момент
 *  ПЕРЕДНЕГО ФРОНТА тактового сигнала (переход CLK 0 → 1) и держит его
 *  до следующего фронта. Фронт ловится сравнением с предыдущим уровнем
 *  CLK, который хранится в state.prevClk. Вход RST — асинхронный сброс
 *  в ноль (действует сразу, не дожидаясь такта).
 *
 *  Это главный герой темы курсовой «накопитель суммы»: именно из
 *  D-триггеров состоит регистр-аккумулятор.
 * ============================================================================
 */
import { ComponentDefinition } from '../types';
import { FlipFlopCard, flipFlopColdStartPins } from '../shared';

export const dFfDef: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'D_FF',
  name: 'D-триггер',
  shortLabel: 'D-FF',
  category: 'memory',
  description: 'Запоминает вход D по переднему фронту CLK, асинхронный сброс RST',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'D-триггер — ячейка памяти на один бит. По ПЕРЕДНЕМУ фронту CLK',
      '(переход 0 → 1) записывает уровень со входа D в Q и держит его',
      'до следующего фронта. Вход RST — асинхронный сброс в 0',
      '(действует сразу, не дожидаясь такта). Из D-триггеров строят',
      'регистры, включая регистр-аккумулятор из темы курсовой.'
    ].join(' '),
    table: {
      columns: ['CLK', 'D', 'RST', 'Q(n+1)'],
      rows: [
        ['↑', '0', '0', '0'],
        ['↑', '1', '0', '1'],
        ['0', '×', '0', 'Q(n) — хранение'],
        ['×', '×', '1', '0 — асинхронный сброс'],
      ],
    },
    videos: [
      { title: 'Поиск: D-триггер', url: 'https://www.youtube.com/results?search_query=D-%D1%82%D1%80%D0%B8%D0%B3%D0%B3%D0%B5%D1%80+%D0%BF%D1%80%D0%B8%D0%BD%D1%86%D0%B8%D0%BF+%D1%80%D0%B0%D0%B1%D0%BE%D1%82%D1%8B' },
      { title: 'Поиск: регистры на D-триггерах', url: 'https://www.youtube.com/results?search_query=%D1%80%D0%B5%D0%B3%D0%B8%D1%81%D1%82%D1%80+%D0%BD%D0%B0+D-%D1%82%D1%80%D0%B8%D0%B3%D0%B3%D0%B5%D1%80%D0%B0%D1%85' },
    ],
  },

  /* 2. ГЕОМЕТРИЯ: входы D, CLK, RST слева; выходы Q и Q̄ справа */
  getGeometry: () => ({
    width: 96,
    height: 84,
    pins: [
      { id: 'd', label: 'D', direction: 'input', x: 0, y: 18 },
      { id: 'clk', label: 'CLK', direction: 'input', x: 0, y: 42, isClock: true },
      { id: 'rst', label: 'RST', direction: 'input', x: 0, y: 66 },
      { id: 'q', label: 'Q', direction: 'output', x: 96, y: 24 },
      { id: 'nq', label: 'Q̄', direction: 'output', x: 96, y: 60, inverted: true },
    ],
  }),

  /* 3. ЛОГИКА — таблица переходов D-триггера */
  evaluate: (_node, inputs, state, ctx) => {
    const d = Boolean(inputs.d);
    const clk = Boolean(inputs.clk);
    const rst = Boolean(inputs.rst);
    let q = Boolean(state.value);
    const prevClk = Boolean(state.prevClk);

    if (rst) {
      // асинхронный сброс — приоритетнее такта
      q = false;
    } else if (!ctx.isColdStart && !prevClk && clk) {
      // передний фронт: 0 → 1. При cold start фронт «не ловим»,
      // чтобы схема не меняла состояние от первой отрисовки
      q = d;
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
      title="D-FF"
      qVal={Boolean(pinValues.q)}
      invalid={false}
      pins={pins}
    />
  ),
};
