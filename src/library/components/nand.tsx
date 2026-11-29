/*
 * ЭЛЕМЕНТ: И-НЕ (NAND) — штрих Шеффера.
 * Инвертированный выход вентиля И: последняя операция булевой алгебры,
 * через которую выражаются все остальные.
 */
import { createGateDefinition } from '../shared';

export const nandDef = createGateDefinition({
  type: 'NAND',
  name: 'И-НЕ (NAND)',
  shortLabel: 'NAND',
  description: 'Штрих Шеффера: инвертированный выход вентиля И',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Штрих Шеффера: вентиль И с инверсией выхода.',
      'Универсальный элемент — из одних только NAND собирается ЛЮБАЯ',
      'цифровая схема, от инвертора до процессора.'
    ].join(' '),
    videos: [
      { title: 'Поиск: вентиль И-НЕ (NAND)', url: 'https://www.youtube.com/results?search_query=%D0%B2%D0%B5%D0%BD%D1%82%D0%B8%D0%BB%D1%8C+%D0%98-%D0%9D%D0%95+NAND+%D1%88%D1%82%D1%80%D0%B8%D1%85+%D0%A8%D0%B5%D1%84%D1%84%D0%B5%D1%80%D0%B0' },
      { title: 'Поиск: почему NAND универсален', url: 'https://www.youtube.com/results?search_query=NAND+%D1%83%D0%BD%D0%B8%D0%B2%D0%B5%D1%80%D1%81%D0%B0%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9+%D1%8D%D0%BB%D0%B5%D0%BC%D0%B5%D0%BD%D1%82' },
    ],
  },
  op: 'and',
  inverted: true,
  shape: 'and',
  multiInput: true,
  symbol: 'NAND',
});
