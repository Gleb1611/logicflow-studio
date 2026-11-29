/*
 * ЭЛЕМЕНТ: ЭКВИВАЛЕНТНОСТЬ (XNOR) — инверсия XOR.
 * Единица при чётном числе единиц (при двух входах — равенство входов).
 */
import { createGateDefinition } from '../shared';

export const xnorDef = createGateDefinition({
  type: 'XNOR',
  name: 'Эквивалентность (XNOR)',
  shortLabel: 'XNOR',
  description: 'Инверсия XOR: чётное число единиц (при 2 входах — равенство)',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Инверсия XOR: на выходе 1 при ЧЁТНОМ числе единиц.',
      'При двух входах — элемент сравнения: выход 1, когда сигналы',
      'на входах одинаковые.'
    ].join(' '),
    videos: [
      { title: 'Поиск: XNOR (эквивалентность)', url: 'https://www.youtube.com/results?search_query=XNOR+%D1%8D%D0%BA%D0%B2%D0%B8%D0%B2%D0%B0%D0%BB%D0%B5%D0%BD%D1%82%D0%BD%D0%BE%D1%81%D1%82%D1%8C' },
      { title: 'Поиск: сравнение двух сигналов', url: 'https://www.youtube.com/results?search_query=%D1%86%D0%B8%D1%84%D1%80%D0%BE%D0%B2%D0%BE%D0%B9+%D0%BA%D0%BE%D0%BC%D0%BF%D0%B0%D1%80%D0%B0%D1%82%D0%BE%D1%80' },
    ],
  },
  op: 'xor',
  inverted: true,
  shape: 'or',
  doubleCurve: true,
  multiInput: true,
  symbol: 'XNOR',
});
