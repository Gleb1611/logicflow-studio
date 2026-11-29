/*
 * ============================================================================
 *  ЭЛЕМЕНТЫ: КОНСТАНТЫ 1 (HIGH) и 0 (LOW)
 * ============================================================================
 *  Простейшие источники: всегда выдают фиксированный логический уровень.
 *  Удобно, когда на вход схемы нужно подать постоянный 0 или 1
 *  (например, «заземлить» вход сброса триггера).
 * ============================================================================
 */
import { ComponentDefinition } from '../types';

/* --- Константа 1: выход всегда true --- */
export const const1Def: ComponentDefinition = {
  type: 'CONST_1',
  name: 'Константа 1 (HIGH)',
  shortLabel: '1',
  category: 'inputs',
  description: 'Постоянный высокий уровень сигнала (логическая 1)',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Постоянный высокий уровень: на выходе всегда логическая 1.',
      'Применяется, когда нужно «подтянуть» вход к единице — например,',
      'неиспользуемый вход сброса триггера.'
    ].join(' '),
    videos: [
      { title: 'Поиск: логические уровни 0 и 1', url: 'https://www.youtube.com/results?search_query=%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B5+%D1%83%D1%80%D0%BE%D0%B2%D0%BD%D0%B8+%D0%BD%D0%BE%D0%BB%D1%8C+%D0%B8+%D0%B5%D0%B4%D0%B8%D0%BD%D0%B8%D1%86%D0%B0' },
      { title: 'Поиск: уровни сигналов TTL и КМОП', url: 'https://www.youtube.com/results?search_query=TTL+%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B5+%D1%83%D1%80%D0%BE%D0%B2%D0%BD%D0%B8' },
    ],
  },

  getGeometry: () => ({
    width: 64,
    height: 40,
    pins: [{ id: 'out', label: 'OUT', direction: 'output', x: 64, y: 20 }],
  }),

  evaluate: () => ({ out: true }),
  coldStartPins: () => ({ out: true }),

  RenderBody: () => (
    <div className="node-card const-card is-high">
      <span className="const-digit">1</span>
      <span className="const-sub">HIGH</span>
    </div>
  ),
};

/* --- Константа 0: выход всегда false --- */
export const const0Def: ComponentDefinition = {
  type: 'CONST_0',
  name: 'Константа 0 (LOW)',
  shortLabel: '0',
  category: 'inputs',
  description: 'Постоянный низкий уровень сигнала (логический 0)',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Постоянный низкий уровень: на выходе всегда логический 0 (аналог земли).',
      'Применяется, когда нужно «прижать» вход к нулю — например,',
      'вход переноса сумматора, когда слагаемых только два.'
    ].join(' '),
    videos: [
      { title: 'Поиск: логические уровни 0 и 1', url: 'https://www.youtube.com/results?search_query=%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B5+%D1%83%D1%80%D0%BE%D0%B2%D0%BD%D0%B8+%D0%BD%D0%BE%D0%BB%D1%8C+%D0%B8+%D0%B5%D0%B4%D0%B8%D0%BD%D0%B8%D1%86%D0%B0' },
      { title: 'Поиск: уровни сигналов TTL и КМОП', url: 'https://www.youtube.com/results?search_query=TTL+%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B5+%D1%83%D1%80%D0%BE%D0%B2%D0%BD%D0%B8' },
    ],
  },

  getGeometry: () => ({
    width: 64,
    height: 40,
    pins: [{ id: 'out', label: 'OUT', direction: 'output', x: 64, y: 20 }],
  }),

  evaluate: () => ({ out: false }),
  coldStartPins: () => ({ out: false }),

  RenderBody: () => (
    <div className="node-card const-card">
      <span className="const-digit">0</span>
      <span className="const-sub">LOW</span>
    </div>
  ),
};
