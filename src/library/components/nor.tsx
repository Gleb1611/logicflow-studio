/*
 * ЭЛЕМЕНТ: ИЛИ-НЕ (NOR) — стрелка Пирса.
 * Инвертированный выход вентиля ИЛИ.
 */
import { createGateDefinition } from '../shared';

export const norDef = createGateDefinition({
  type: 'NOR',
  name: 'ИЛИ-НЕ (NOR)',
  shortLabel: 'NOR',
  description: 'Стрелка Пирса: инвертированный выход вентиля ИЛИ',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Стрелка Пирса: вентиль ИЛИ с инверсией выхода.',
      'Классическое применение — RS-триггер всего из двух NOR-вентилей',
      '(см. пресет с RS-защёлкой на NOR).'
    ].join(' '),
    videos: [
      { title: 'Поиск: вентиль ИЛИ-НЕ (NOR)', url: 'https://www.youtube.com/results?search_query=%D0%B2%D0%B5%D0%BD%D1%82%D0%B8%D0%BB%D1%8C+%D0%98%D0%9B%D0%98-%D0%9D%D0%95+NOR+%D1%81%D1%82%D1%80%D0%B5%D0%BB%D0%BA%D0%B0+%D0%9F%D0%B8%D1%80%D1%81%D0%B0' },
      { title: 'Поиск: RS-триггер из NOR', url: 'https://www.youtube.com/results?search_query=RS+%D1%82%D1%80%D0%B8%D0%B3%D0%B3%D0%B5%D1%80+%D0%BD%D0%B0+NOR+%D1%8D%D0%BB%D0%B5%D0%BC%D0%B5%D0%BD%D1%82%D0%B0%D1%85' },
    ],
  },
  op: 'or',
  inverted: true,
  shape: 'or',
  multiInput: true,
  symbol: 'NOR',
});
